<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TutoringSession;
use App\Models\User;
use App\Support\PayrollCalculator;
use App\Support\SafeWrite;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function index(Request $request): Response
    {
        $this->adminOnly($request);

        $sessions = TutoringSession::where('status', 'completed')
            ->whereHas('payment', fn ($q) => $q->where('status', 'paid'))
            ->whereNotIn('id', DB::table('payouts')->pluck('session_id'))
            ->with(['tutor:id,name,is_owner', 'tutor.tutorProfile:id,user_id,gcash_number', 'payment:id,session_id,amount,tip_amount', 'studentProfile:id,student_name'])
            ->orderBy('session_date')
            ->get();

        $tutors = $sessions->groupBy('tutor_id')->map(function ($group) {
            $tutor = $group->first()->tutor;
            $rows = $group->map(function ($s) use ($tutor) {
                $price = (float) $s->payment->amount;
                $tip = (float) ($s->payment->tip_amount ?? 0);
                $share = PayrollCalculator::tutorShare($price, $tutor);

                return [
                    'id' => $s->id,
                    'date' => substr((string) $s->session_date, 0, 10),
                    'student' => $s->studentProfile?->student_name,
                    'subject' => $s->subject,
                    'price' => $price,
                    'tutor_share' => $share,
                    'admin_share' => PayrollCalculator::adminShare($price, $tutor),
                    'tip' => $tip,
                    'owed' => round($share + $tip, 2),
                ];
            })->values();

            return [
                'tutor_id' => $tutor->id,
                'name' => $tutor->name,
                'gcash' => $tutor->tutorProfile?->gcash_number,
                'owner' => PayrollCalculator::isOwner($tutor),
                'sessions' => $rows,
                'total_owed' => round($rows->sum('owed'), 2),
                'admin_total' => round($rows->sum('admin_share'), 2),
            ];
        })->reject(fn ($t) => $t['owner'])->values();

        // One row per payout (a tutor, a GCash reference, a day), not one per session.
        $history = DB::table('payouts')->join('users', 'users.id', '=', 'payouts.tutor_id')
            ->select([
                'payouts.tutor_id',
                'users.name',
                'payouts.reference',
                DB::raw('date(payouts.paid_at) as paid_on'),
                DB::raw('max(payouts.paid_at) as paid_at'),
                DB::raw('sum(payouts.tutor_amount) as total'),
                DB::raw('count(*) as sessions'),
            ])
            ->groupBy('payouts.tutor_id', 'users.name', 'payouts.reference', DB::raw('date(payouts.paid_at)'))
            ->orderByDesc('paid_at')
            ->limit(30)
            ->get()
            ->map(fn ($row) => [
                'tutor_id' => $row->tutor_id,
                'name' => $row->name,
                'reference' => $row->reference,
                'paid_at' => $row->paid_at ? Carbon::parse($row->paid_at)->toIso8601String() : null,
                'total' => round((float) $row->total, 2),
                'sessions' => (int) $row->sessions,
            ]);

        return Inertia::render('Admin/Payroll/Index', ['tutors' => $tutors, 'history' => $history]);
    }

    public function pay(Request $request, int $tutor): RedirectResponse
    {
        $this->adminOnly($request);

        $data = $request->validate(['reference' => ['required', 'string', 'max:100']]);

        // The owner keeps 100% of their sessions, so there is nothing to pay out.
        if (PayrollCalculator::isOwner(User::find($tutor))) {
            return back();
        }

        $sessions = TutoringSession::where('tutor_id', $tutor)
            ->where('status', 'completed')
            ->whereHas('payment', fn ($q) => $q->where('status', 'paid'))
            ->whereNotIn('id', DB::table('payouts')->pluck('session_id'))
            ->with(['tutor', 'payment'])
            ->get();

        SafeWrite::run(function () use ($sessions, $tutor, $data) {
            foreach ($sessions as $s) {
                $amount = PayrollCalculator::tutorShare((float) $s->payment->amount, $s->tutor) + (float) ($s->payment->tip_amount ?? 0);
                DB::table('payouts')->insert([
                    'session_id' => $s->id,
                    'tutor_id' => $tutor,
                    'tutor_amount' => round($amount, 2),
                    'reference' => $data['reference'],
                    'paid_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }, 'The payout couldn’t be recorded, so no sessions were marked as paid out. Please try again.');

        return back()->with('status', 'payout-recorded');
    }

    private function adminOnly(Request $request): void
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }
    }
}
