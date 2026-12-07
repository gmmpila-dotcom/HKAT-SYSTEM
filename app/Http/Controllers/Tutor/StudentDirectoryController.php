<?php

namespace App\Http\Controllers\Tutor;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\ProgressNote;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Support\RateCalculator;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * My Students: each student this tutor teaches, shown the same way the
 * parent's Progress page shows them, but only for this tutor's sessions.
 * Notes and photos are added per session (the wrap-up panel).
 */
class StudentDirectoryController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($user->role !== 'tutor') {
            abort(403);
        }

        $today = Carbon::now('Asia/Manila')->toDateString();

        $students = StudentProfile::whereHas('sessions', fn ($q) => $q->where('tutor_id', $user->id))
            ->with([
                'parent:id,name,phone',
                'sessions' => fn ($q) => $q->where('tutor_id', $user->id)
                    ->where('status', '!=', 'cancelled')
                    ->with(['progressNote:id,session_id,note', 'photos'])
                    ->orderBy('session_date')
                    ->orderBy('start_time'),
            ])
            ->get()
            ->map(fn (StudentProfile $student) => $this->card($student, $user->id, $today))
            ->sortBy(fn (array $s) => [$s['next'] ? 0 : 1, $s['next']['date'] ?? '', $s['next'] ? '' : $this->invert($s['stats']['last'])])
            ->values();

        return Inertia::render('Tutor/Students/Index', [
            'students' => $students,
            'needsTotal' => $students->sum(fn ($s) => count($s['needsNote'])),
        ]);
    }

    private function card(StudentProfile $student, int $tutorId, string $today): array
    {
        $sessions = $student->sessions;
        $done = $sessions->where('status', 'completed')->values();
        $hours = fn (TutoringSession $s) => RateCalculator::hours($this->time($s->start_time), $this->time($s->end_time));

        $next = $sessions
            ->whereIn('status', ['pending', 'confirmed'])
            ->first(fn ($s) => $s->session_date->toDateString() >= $today);

        // Everything the wrap-up panel needs, for each completed session.
        $wrap = fn (TutoringSession $s) => [
            'id' => $s->id,
            'subject' => $s->subject,
            'session_date' => $s->session_date->toDateString(),
            'start_time' => $this->time($s->start_time),
            'end_time' => $this->time($s->end_time),
            'student_profile' => ['student_name' => $student->student_name],
            'progress_note' => $s->progressNote ? ['note' => $s->progressNote->note] : null,
            'photos' => $s->photos->map(fn ($p) => ['id' => $p->id, 'url' => $p->url, 'caption' => $p->caption])->values(),
        ];

        $needsNote = $done->filter(fn ($s) => ! $s->progressNote)->sortByDesc(fn ($s) => $s->session_date->toDateString().$this->time($s->start_time))->map($wrap)->values();

        $subjects = $done->groupBy('subject')->map(function (Collection $list, string $subject) use ($hours, $wrap) {
            $noted = $list->filter(fn ($s) => $s->progressNote)->last();
            $photos = $list->flatMap(fn ($s) => $s->photos)->sortByDesc('id')->values();

            return [
                'subject' => $subject,
                'sessions' => $list->count(),
                'hours' => round($list->sum($hours), 1),
                'last' => $list->last()->session_date->toDateString(),
                'note' => $noted ? ['text' => $noted->progressNote->note, 'date' => $noted->session_date->toDateString()] : null,
                'photos' => $photos->take(4)->map(fn ($p) => ['id' => $p->id, 'url' => $p->url, 'caption' => $p->caption])->values(),
                'photoCount' => $photos->count(),
                'history' => $list->reverse()->take(5)->map($wrap)->values(),
            ];
        })->sortByDesc('last')->values();

        $earlier = ProgressNote::where('student_profile_id', $student->id)
            ->where('tutor_id', $tutorId)
            ->whereNull('session_id')
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($n) => ['id' => $n->id, 'text' => $n->note, 'date' => $n->created_at->toDateString()])
            ->values();

        $conversation = Conversation::where('tutor_id', $tutorId)
            ->whereIn('session_id', $sessions->pluck('id'))
            ->latest('updated_at')
            ->value('id');

        return [
            'id' => $student->id,
            'name' => $student->student_name,
            'grade' => $student->grade_level,
            'notesForTutors' => $student->notes,
            'parent' => ['name' => $student->parent?->name, 'phone' => $student->parent?->phone],
            'conversationId' => $conversation,
            // With no chat yet, "Message parent" starts one about this session.
            'chatSessionId' => ($next ?? $sessions->last())?->id,
            'subjects' => $sessions->pluck('subject')->unique()->values()->all(),
            'next' => $next ? ['date' => $next->session_date->toDateString(), 'start' => $this->time($next->start_time), 'subject' => $next->subject] : null,
            'stats' => [
                'sessions' => $done->count(),
                'hours' => round($done->sum($hours), 1),
                'subjects' => $subjects->count(),
                'last' => $done->last()?->session_date->toDateString(),
            ],
            'needsNote' => $needsNote,
            'subjectCards' => $subjects,
            'earlierNotes' => $earlier,
        ];
    }

    private function time($value): string
    {
        return substr((string) $value, 0, 5);
    }

    /** Sorts newer "last session" dates first among students with nothing upcoming. */
    private function invert(?string $date): string
    {
        return $date ? strtr($date, '0123456789', '9876543210') : 'z';
    }
}
