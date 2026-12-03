<?php

namespace App\Http\Controllers\Parent;

use App\Http\Controllers\Controller;
use App\Models\ProgressNote;
use App\Models\SessionPhoto;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($user->role !== 'parent') {
            abort(403);
        }

        $sessions = TutoringSession::whereHas('studentProfile', function ($query) use ($user) {
            $query->where('parent_id', $user->id);
        })
            ->with([
                'studentProfile:id,parent_id,student_name',
                'tutor:id,name',
                'tutor.tutorProfile:id,user_id,photo_path',
                'payment:id,session_id,status,paid_at,refunded_at',
                'review:id,session_id,rating,comment',
            ])
            ->orderByDesc('session_date')
            ->orderBy('start_time')
            ->get();

        $students = StudentProfile::where('parent_id', $user->id)
            ->with(['progressNotes' => fn ($q) => $q->with('tutor:id,name')->latest()])
            ->get(['id', 'student_name', 'grade_level']);

        return Inertia::render('Parent/Dashboard', [
            'sessions' => $sessions,
            'students' => $students,
            'latestNote' => $this->latestNote($students->pluck('id')->all()),
            'flashStatus' => session('status'),
        ]);
    }

    /**
     * The newest tutor note for any of the parent's children, with up to three
     * photo thumbnails from the same session, for the sidebar.
     */
    private function latestNote(array $studentIds): ?array
    {
        $note = ProgressNote::whereIn('student_profile_id', $studentIds)
            ->with(['tutor:id,name', 'session:id,subject,session_date', 'studentProfile:id,student_name'])
            ->latest()
            ->latest('id')
            ->first();

        if (! $note) {
            return null;
        }

        $photos = $note->session_id
            ? SessionPhoto::where('session_id', $note->session_id)->orderBy('id')->get()
            : collect();

        return [
            'note' => $note->note,
            'tutor' => $note->tutor?->name,
            'subject' => $note->session?->subject,
            'student' => $note->studentProfile?->student_name,
            'date' => ($note->session?->session_date ?? $note->created_at)?->toDateString(),
            'photos' => $photos->take(3)->map(fn (SessionPhoto $photo) => $photo->url)->values(),
            'photoCount' => $photos->count(),
        ];
    }
}
