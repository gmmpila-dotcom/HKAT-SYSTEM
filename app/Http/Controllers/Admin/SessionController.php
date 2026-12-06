<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Notifications\SessionStatusNotification;
use App\Support\SafeWrite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SessionController extends Controller
{
    public function index(Request $request): Response
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        $student = $request->filled('student')
            ? StudentProfile::find($request->integer('student'))
            : null;

        $sessions = TutoringSession::with(['studentProfile', 'tutor:id,name', 'payment'])
            ->when($student, fn ($query) => $query->where('student_profile_id', $student->id))
            ->orderBy('session_date', 'desc')
            ->orderBy('start_time', 'desc')
            ->get();

        return Inertia::render('Admin/Sessions/Index', [
            'sessions' => $sessions,
            'studentFilter' => $student ? ['id' => $student->id, 'name' => $student->student_name] : null,
        ]);
    }

    public function markAsPaid(Payment $payment): RedirectResponse
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        // Only an unpaid payment can be marked paid; doing it twice would move
        // paid_at and send the parent a second notice.
        if ($payment->status !== 'pending') {
            return back()->withErrors(['payment' => 'This payment is no longer unpaid, so it can’t be marked as paid again.']);
        }

        $payment->load('session.studentProfile.parent', 'session.tutor');

        SafeWrite::run(function () use ($payment) {
            DB::table('payments')->where('id', $payment->id)->update([
                'status' => 'paid',
                'paid_at' => now(),
                'method_label' => 'Marked paid by admin',
                'updated_at' => now(),
            ]);

            $this->notifyParticipants(
                $payment->session,
                'Payment marked as paid',
                'Your session payment has been marked as paid. It is ready for confirmation.',
                route('parent.billing.index', ['focus' => 'payment-'.$payment->id]),
                route('tutor.dashboard', ['focus' => 'session-'.$payment->session_id]),
            );
        }, 'The payment couldn’t be marked as paid. Please try again.');

        return redirect()->back()->with('status', 'payment-marked-paid');
    }

    public function confirm(TutoringSession $session): RedirectResponse
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        $session->loadMissing('payment');

        if ($session->payment?->status !== 'paid') {
            throw ValidationException::withMessages([
                'session' => 'A session can only be confirmed after its payment is marked as paid.',
            ]);
        }

        SafeWrite::run(function () use ($session) {
            $session->update(['status' => 'confirmed']);

            $this->notifyParticipants(
                $session,
                'Session confirmed',
                'Your tutoring session has been confirmed.',
                route('parent.dashboard', ['focus' => 'session-'.$session->id]),
                route('tutor.dashboard', ['focus' => 'session-'.$session->id]),
            );
        }, 'The session couldn’t be confirmed. Please try again.');

        return redirect()->back()->with('status', 'session-confirmed');
    }

    public function complete(TutoringSession $session): RedirectResponse
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        if ($session->status !== 'confirmed') {
            throw ValidationException::withMessages([
                'session' => 'Only confirmed sessions can be marked as completed.',
            ]);
        }

        SafeWrite::run(function () use ($session) {
            $session->update(['status' => 'completed']);

            $this->notifyParticipants(
                $session,
                'Session completed',
                'Your tutoring session has been marked as completed.',
                route('parent.dashboard', ['focus' => 'session-'.$session->id]),
                route('tutor.dashboard', ['focus' => 'session-'.$session->id]),
            );
        }, 'The session couldn’t be marked as completed. Please try again.');

        return redirect()->back()->with('status', 'session-completed');
    }

    public function cancel(TutoringSession $session): RedirectResponse
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        if (in_array($session->status, ['completed', 'cancelled'], true)) {
            throw ValidationException::withMessages([
                'session' => 'This session can no longer be cancelled.',
            ]);
        }

        SafeWrite::run(function () use ($session) {
            $session->update(['status' => 'cancelled']);

            $this->notifyParticipants(
                $session,
                'Session cancelled',
                'Your tutoring session has been cancelled by an administrator.',
                route('parent.dashboard', ['focus' => 'session-'.$session->id]),
                route('tutor.dashboard', ['focus' => 'session-'.$session->id]),
            );
        }, 'The session couldn’t be cancelled. Please try again.');

        return redirect()->back()->with('status', 'session-cancelled');
    }

    private function notifyParticipants(
        TutoringSession $session,
        string $title,
        string $message,
        string $parentUrl,
        string $tutorUrl,
    ): void {
        $session->loadMissing('studentProfile.parent', 'tutor');

        $session->studentProfile?->parent?->notify(new SessionStatusNotification($title, $message, $parentUrl));
        $session->tutor?->notify(new SessionStatusNotification($title, $message, $tutorUrl));
    }
}
