<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Review;
use App\Models\TutoringSession;
use App\Models\User;
use App\Support\PayrollCalculator;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    private const TZ = 'Asia/Manila';

    private const RANGES = [1, 3, 6];

    private const SERVICE_TYPES = [
        'onsite' => 'On-site',
        'home' => 'Home based',
        'online' => 'Online class',
        'online_1on1' => 'Online 1-on-1',
    ];

    public function index(Request $request): Response
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }

        $range = in_array($request->integer('range'), self::RANGES, true) ? $request->integer('range') : 6;
        $months = $this->months($range);
        $from = $months[0]['start'];
        $to = $months[count($months) - 1]['end'];

        $sessions = TutoringSession::with(['payment', 'studentProfile.parent:id,name', 'tutor:id,name'])
            ->whereDate('session_date', '>=', $from->toDateString())
            ->whereDate('session_date', '<=', $to->toDateString())
            ->get();

        return Inertia::render('Admin/Reports/Index', [
            'range' => $range,
            'period' => ['from' => $from->format('F Y'), 'to' => $to->format('F Y')],
            'revenue' => $this->revenueByServiceType($months),
            'collection' => $this->collection($sessions),
            'status' => $this->statusBreakdown($sessions),
            'attendance' => $this->attendance(),
            'tutors' => $this->tutorWorkload($sessions),
            'subjects' => $this->topSubjects($sessions),
        ]);
    }

    /** 6. Held vs cancelled sessions for each of the last 5 weeks (Sunday to Saturday). */
    private function attendance(): array
    {
        $now = Carbon::now(self::TZ);
        $weeks = [];
        for ($i = 4; $i >= 0; $i--) {
            $start = $now->copy()->startOfWeek(Carbon::SUNDAY)->subWeeks($i);
            $weeks[] = [
                'label' => $start->format('M j'),
                'start' => $start->toDateString(),
                'end' => $start->copy()->endOfWeek(Carbon::SATURDAY)->toDateString(),
            ];
        }

        $held = TutoringSession::with('studentProfile:id,student_name')
            ->whereIn('status', ['completed', 'cancelled'])
            ->whereDate('session_date', '>=', $weeks[0]['start'])
            ->whereDate('session_date', '<=', $weeks[4]['end'])
            ->get(['id', 'student_profile_id', 'session_date', 'status']);

        $rows = array_map(function (array $week) use ($held) {
            $inWeek = $held->filter(function ($s) use ($week) {
                $date = substr((string) $s->session_date, 0, 10);

                return $date >= $week['start'] && $date <= $week['end'];
            });

            return [
                'label' => $week['label'],
                'attended' => $inWeek->where('status', 'completed')->count(),
                'missed' => $inWeek->where('status', 'cancelled')->count(),
            ];
        }, $weeks);

        $attended = array_sum(array_column($rows, 'attended'));
        $missed = array_sum(array_column($rows, 'missed'));

        $topMissed = $held->where('status', 'cancelled')
            ->groupBy('student_profile_id')
            ->map(fn (Collection $group) => ['name' => $group->first()->studentProfile?->student_name, 'count' => $group->count()])
            ->sortByDesc('count')
            ->first();

        return [
            'weeks' => $rows,
            'rate' => ($attended + $missed) > 0 ? (int) round($attended / ($attended + $missed) * 100) : null,
            'topMissed' => $topMissed,
        ];
    }

    /** @return array<int, array{label: string, start: Carbon, end: Carbon}> */
    private function months(int $count): array
    {
        $now = Carbon::now(self::TZ);
        $months = [];
        for ($i = $count - 1; $i >= 0; $i--) {
            $start = $now->copy()->startOfMonth()->subMonthsNoOverflow($i);
            $months[] = ['label' => $start->format('M'), 'start' => $start, 'end' => $start->copy()->endOfMonth()];
        }

        return $months;
    }

    /** 1. Paid amounts per month, split by how the session was held. */
    private function revenueByServiceType(array $months): array
    {
        // Refunded payments are money given back, so they don't count as revenue.
        $paid = Payment::where('status', 'paid')
            ->whereNull('refunded_at')
            ->whereNotNull('paid_at')
            ->whereBetween('paid_at', [$months[0]['start']->copy()->utc(), $months[count($months) - 1]['end']->copy()->utc()])
            ->with('session:id,location_type')
            ->get(['id', 'session_id', 'amount', 'paid_at']);

        $series = [];
        foreach (self::SERVICE_TYPES as $key => $name) {
            $values = [];
            foreach ($months as $m) {
                $values[] = round((float) $paid
                    ->filter(fn (Payment $p) => ($p->session?->location_type ?? 'onsite') === $key
                        && $p->paid_at->copy()->setTimezone(self::TZ)->between($m['start'], $m['end']))
                    ->sum('amount'), 2);
            }
            $series[] = ['key' => $key, 'name' => $name, 'values' => $values];
        }

        return [
            'labels' => array_map(fn ($m) => $m['label'], $months),
            'series' => $series,
        ];
    }

    /** 2. Billed vs collected for sessions in the range, plus everyone who still owes (any date). */
    private function collection(Collection $sessions): array
    {
        $billable = $sessions->filter(fn ($s) => $s->status !== 'cancelled' && $s->payment);
        $billed = (float) $billable->sum(fn ($s) => (float) $s->payment->amount);
        $paid = (float) $billable->filter(fn ($s) => $s->payment->status === 'paid')->sum(fn ($s) => (float) $s->payment->amount);

        $today = Carbon::now(self::TZ)->startOfDay();
        $owing = TutoringSession::with(['payment', 'studentProfile.parent:id,name'])
            ->where('status', '!=', 'cancelled')
            ->whereHas('payment', fn ($q) => $q->where('status', '!=', 'paid'))
            ->get()
            ->groupBy('student_profile_id')
            ->map(function (Collection $group) use ($today) {
                $oldest = Carbon::parse(substr((string) $group->min('session_date'), 0, 10), self::TZ);

                return [
                    'student_id' => $group->first()->student_profile_id,
                    'student' => $group->first()->studentProfile?->student_name,
                    'parent' => $group->first()->studentProfile?->parent?->name,
                    'count' => $group->count(),
                    'amount' => round((float) $group->sum(fn ($s) => (float) $s->payment->amount), 2),
                    'days' => max(0, (int) $oldest->diffInDays($today, false)),
                ];
            })
            ->sortByDesc('amount')
            ->values();

        return [
            'billed' => round($billed, 2),
            'paid' => round($paid, 2),
            'owing' => $owing,
        ];
    }

    /** 3. How many booked sessions got confirmed, were held, were cancelled, or are still waiting. */
    private function statusBreakdown(Collection $sessions): array
    {
        return [
            'booked' => $sessions->count(),
            'confirmed' => $sessions->whereIn('status', ['confirmed', 'completed'])->count(),
            'completed' => $sessions->where('status', 'completed')->count(),
            'cancelled' => $sessions->where('status', 'cancelled')->count(),
            'pending' => $sessions->where('status', 'pending')->count(),
        ];
    }

    /** 4. Per tutor: completed sessions and hours in the range, revenue, rating, and payout still owed. */
    private function tutorWorkload(Collection $sessions): Collection
    {
        $paidOut = DB::table('payouts')->pluck('session_id');
        $owedSessions = TutoringSession::where('status', 'completed')
            ->whereHas('payment', fn ($q) => $q->where('status', 'paid'))
            ->whereNotIn('id', $paidOut)
            ->with(['tutor', 'payment'])
            ->get()
            ->groupBy('tutor_id');

        $ratings = Review::query()->select('tutor_id', DB::raw('avg(rating) as rating'), DB::raw('count(*) as reviews'))
            ->groupBy('tutor_id')->get()->keyBy('tutor_id');

        return User::where('role', 'tutor')->orderBy('name')->get(['id', 'name', 'is_owner'])
            ->map(function (User $tutor) use ($sessions, $owedSessions, $ratings) {
                $mine = $sessions->where('tutor_id', $tutor->id);
                $done = $mine->where('status', 'completed');
                $minutes = $done->sum(function ($s) {
                    $start = Carbon::parse((string) $s->start_time);
                    $end = Carbon::parse((string) $s->end_time);

                    return max(0, $start->diffInMinutes($end, false));
                });
                $owed = ($owedSessions->get($tutor->id) ?? collect())->sum(fn ($s) => PayrollCalculator::tutorShare((float) $s->payment->amount, $s->tutor) + (float) ($s->payment->tip_amount ?? 0));
                $rating = $ratings->get($tutor->id);
                $owner = PayrollCalculator::isOwner($tutor);

                return [
                    'id' => $tutor->id,
                    'name' => $tutor->name,
                    'sessions' => $done->count(),
                    'upcoming' => $mine->whereIn('status', ['pending', 'confirmed'])->count(),
                    'hours' => round($minutes / 60, 1),
                    'revenue' => round((float) $mine->filter(fn ($s) => $s->payment?->status === 'paid' && ! $s->payment->refunded_at)->sum(fn ($s) => (float) $s->payment->amount), 2),
                    'rating' => $rating ? round((float) $rating->rating, 1) : null,
                    'reviews' => $rating ? (int) $rating->reviews : 0,
                    'owner' => $owner,
                    // The owner keeps 100% and isn't paid out, same as the Payroll page.
                    'owed' => $owner ? 0.0 : round((float) $owed, 2),
                ];
            })
            ->values();
    }

    /** 5. Completed sessions per subject, most booked first. */
    private function topSubjects(Collection $sessions): Collection
    {
        return $sessions->where('status', 'completed')
            ->groupBy(fn ($s) => strtolower(trim((string) $s->subject)))
            ->map(fn (Collection $group) => ['name' => trim((string) $group->first()->subject), 'count' => $group->count()])
            ->sortByDesc('count')
            ->take(8)
            ->values();
    }
}
