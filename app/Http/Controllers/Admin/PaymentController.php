<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\User;
use App\Support\RateCalculator;
use App\Support\StandardRates;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    private const CATEGORIES = ['academic', 'special', 'arts', 'home'];

    public function index(Request $request): Response
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }

        $payments = Payment::with([
            'session.studentProfile:id,parent_id,student_name,grade_level',
            'session.studentProfile.parent:id,name',
            'session.tutor:id,name',
        ])->latest()->get();

        $now = now();
        // Refunded payments were given back, so they're left out of revenue charts and totals.
        $paid = $payments->where('status', 'paid')->whereNull('refunded_at');
        $recent = $paid->filter(fn (Payment $p) => $p->paid_at && $p->paid_at->greaterThanOrEqualTo($now->copy()->subDays(30)));

        return Inertia::render('Admin/Payments/Index', [
            'payments' => $payments->map(fn (Payment $p) => $this->row($p))->values(),
            'charts' => [
                'week' => $this->buckets($paid, 5, 'week', $now),
                'month' => $this->buckets($paid, 6, 'month', $now),
            ],
            'totals' => [
                'collected' => (float) $recent->sum('amount'),
                'pending' => (float) $payments->where('status', 'pending')->filter(fn (Payment $p) => $p->session?->status !== 'cancelled')->sum('amount'),
            ],
            'rates' => StandardRates::all(),
            'tutors' => User::where('role', 'tutor')->orderBy('name')->get(['id', 'name']),
            'tutorRates' => DB::table('tutor_rate_cards')->get()->mapWithKeys(fn ($r) => [$r->user_id => json_decode($r->rates, true)]),
        ]);
    }

    private function category(Payment $payment): string
    {
        $session = $payment->session;

        if (! $session) {
            return 'academic';
        }

        if ($session->location_type === 'home') {
            return 'home';
        }

        return RateCalculator::kind((string) $session->subject);
    }

    private function row(Payment $payment): array
    {
        $session = $payment->session;
        $student = $session?->studentProfile;
        $category = $this->category($payment);

        $start = $session ? substr((string) $session->start_time, 0, 5) : null;
        $end = $session ? substr((string) $session->end_time, 0, 5) : null;
        $hours = $session ? RateCalculator::hours($start, $end) : 0;

        // The price saved when the session was booked, not today's rate card,
        // so editing rates later never rewrites an old invoice.
        $rate = null;
        if ($session && $session->rate_applied !== null && $hours > 0 && in_array($category, ['academic', 'home'], true)) {
            $rate = round((float) $session->rate_applied / $hours, 2);
        }

        return [
            'id' => $payment->id,
            'invoice' => 'INV-'.$payment->created_at->format('Y').'-'.str_pad((string) $payment->id, 4, '0', STR_PAD_LEFT),
            'amount' => (float) $payment->amount,
            'status' => $payment->status,
            'refunded_at' => $payment->refunded_at?->toIso8601String(),
            'refund_reference' => $payment->refund_reference,
            'method' => $payment->method_label ?: $payment->payment_method,
            'reference' => $payment->transaction_reference,
            'paid_at' => $payment->paid_at?->toIso8601String(),
            'category' => $category,
            'date' => ($payment->paid_at ?? $payment->created_at)->toDateString(),
            'session_status' => $session?->status,
            'student' => $student?->student_name,
            'parent' => $student?->parent?->name,
            'grade' => $student?->grade_level,
            'tutor' => $session?->tutor?->name,
            'subject' => $session?->subject,
            'session_type' => $session?->session_type,
            'location' => $session?->location_type,
            'session_date' => $session ? substr((string) $session->session_date, 0, 10) : null,
            'start_time' => $start,
            'end_time' => $end,
            'hours' => $hours,
            'rate' => $rate,
        ];
    }

    private function buckets($paid, int $count, string $unit, Carbon $now): array
    {
        $labels = [];
        $series = array_fill_keys(self::CATEGORIES, []);

        for ($i = $count - 1; $i >= 0; $i--) {
            if ($unit === 'week') {
                $start = $now->copy()->startOfWeek(Carbon::SUNDAY)->subWeeks($i);
                $end = $start->copy()->endOfWeek(Carbon::SATURDAY);
                $labels[] = $start->format('M j');
            } else {
                $start = $now->copy()->startOfMonth()->subMonthsNoOverflow($i);
                $end = $start->copy()->endOfMonth();
                $labels[] = $start->format('M');
            }

            $inRange = $paid->filter(fn (Payment $p) => $p->paid_at && $p->paid_at->between($start, $end));

            foreach (self::CATEGORIES as $category) {
                $series[$category][] = (float) $inRange
                    ->filter(fn (Payment $p) => $this->category($p) === $category)
                    ->sum('amount');
            }
        }

        return ['labels' => $labels, 'series' => $series];
    }
}
