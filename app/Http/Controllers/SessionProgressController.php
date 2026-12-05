<?php

namespace App\Http\Controllers;

use App\Models\TutoringSession;
use App\Notifications\SessionStatusNotification;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SessionProgressController extends Controller
{
    private const TZ = 'Asia/Manila';

    public function start(Request $request, TutoringSession $session): RedirectResponse
    {
        $this->guard($request, $session);

        if ($session->status !== 'confirmed') {
            $this->fail('Only confirmed sessions can be started.');
        }

        if ($session->started_at) {
            $this->fail('This session was already started.');
        }

        $date = substr((string) $session->session_date, 0, 10);
        $start = Carbon::parse($date.' '.substr((string) $session->start_time, 0, 5), self::TZ);
        $now = Carbon::now(self::TZ);

        if (! $now->isSameDay($start) || $now->lt($start->copy()->subMinutes(15))) {
            $this->fail('You can start a session on its date, from 15 minutes before the start time.');
        }

        DB::table('tutoring_sessions')->where('id', $session->id)->update(['started_at' => now(), 'updated_at' => now()]);
        $this->tell($session, 'Session started', 'Your tutoring session has started.');

        return back()->with('status', 'session-started');
    }

    public function finish(Request $request, TutoringSession $session): RedirectResponse
    {
        $this->guard($request, $session);

        if ($session->status !== 'confirmed' || ! $session->started_at) {
            $this->fail('Start the session before ending it.');
        }

        DB::table('tutoring_sessions')->where('id', $session->id)->update([
            'ended_at' => now(),
            'status' => 'completed',
            'updated_at' => now(),
        ]);
        $this->tell($session, 'Session completed', 'Your tutoring session is complete.');

        return back()->with('status', 'session-completed')->with('wrapUp', $session->id);
    }

    private function guard(Request $request, TutoringSession $session): void
    {
        $user = $request->user();

        if ($user->role !== 'tutor' || (int) $session->tutor_id !== (int) $user->id) {
            abort(403);
        }
    }

    private function fail(string $message): void
    {
        throw ValidationException::withMessages(['session' => $message]);
    }

    private function tell(TutoringSession $session, string $title, string $message): void
    {
        $session->load('studentProfile.parent');
        $session->studentProfile?->parent?->notify(new SessionStatusNotification($title, $message, route('parent.dashboard', ['focus' => 'session-'.$session->id])));
    }
}