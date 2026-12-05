<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Notifications\SessionStatusNotification;
use App\Support\SafeWrite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** The admin records that a cancelled session's payment was given back to the parent. */
class RefundController extends Controller
{
    public function store(Request $request, Payment $payment): RedirectResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }

        $validated = $request->validate(['reference' => ['required', 'string', 'max:100']]);

        $payment->load('session.studentProfile.parent');

        if ($payment->session?->status !== 'cancelled' || $payment->status !== 'paid') {
            throw ValidationException::withMessages(['payment' => 'Only a paid payment for a cancelled session can be refunded.']);
        }

        if ($payment->refunded_at) {
            throw ValidationException::withMessages(['payment' => 'This payment was already marked as refunded.']);
        }

        SafeWrite::run(function () use ($payment, $validated) {
            DB::table('payments')->where('id', $payment->id)->update([
                'refunded_at' => now(),
                'refund_reference' => $validated['reference'],
                'updated_at' => now(),
            ]);

            $payment->session?->studentProfile?->parent?->notify(new SessionStatusNotification(
                'Refund sent',
                'The studio refunded your payment for the cancelled '.$payment->session->subject.' session (reference '.$validated['reference'].').',
                route('parent.dashboard', ['focus' => 'session-'.$payment->session_id]),
            ));
        }, 'The refund couldn’t be recorded. Please try again.');

        return back()->with('status', 'payment-refunded');
    }
}
