<?php

namespace App\Http\Controllers\Parent;

use App\Http\Controllers\Controller;
use App\Models\TutoringSession;
use App\Models\User;
use App\Notifications\SessionStatusNotification;
use App\Support\SafeWrite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * A parent cancels their own booking. Only allowed while the session is
 * still pending and not paid, so no money has moved and nothing needs a
 * refund. Paid or confirmed sessions are cancelled by the admin.
 */
class CancelBookingController extends Controller
{
    public function __invoke(Request $request, TutoringSession $session): RedirectResponse
    {
        $user = $request->user();

        if ($user->role !== 'parent') {
            abort(403);
        }

        $session->load(['studentProfile:id,parent_id,student_name', 'payment', 'tutor:id,name']);

        if ((int) $session->studentProfile?->parent_id !== (int) $user->id) {
            abort(403);
        }

        if ($session->status !== 'pending' || $session->payment?->status === 'paid') {
            throw ValidationException::withMessages([
                'session' => 'This booking is already paid or confirmed, so it can’t be cancelled here. Please message the admin.',
            ]);
        }

        SafeWrite::run(function () use ($session) {
            $session->update(['status' => 'cancelled']);
        }, 'The booking couldn’t be cancelled. Please try again.');

        $when = substr((string) $session->session_date, 0, 10).' '.substr((string) $session->start_time, 0, 5);
        $what = $session->subject.' for '.($session->studentProfile?->student_name ?? 'a student').' on '.$when;

        $session->tutor?->notify(new SessionStatusNotification(
            'Booking cancelled',
            'The parent cancelled '.$what.'.',
            route('tutor.dashboard', ['focus' => 'session-'.$session->id]),
        ));

        User::where('role', 'admin')->get()->each(fn (User $admin) => $admin->notify(new SessionStatusNotification(
            'Booking cancelled by parent',
            $user->name.' cancelled '.$what.' before paying.',
            route('admin.sessions.index', ['focus' => 'session-'.$session->id]),
        )));

        return back()->with('status', 'booking-cancelled');
    }
}
