<?php

namespace App\Http\Controllers\Parent;

use App\Http\Controllers\Controller;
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
 * Progress for each of the parent's children: what they have done per subject,
 * the tutor's latest note for that subject, photos, and milestones.
 */
class ProgressController extends Controller
{
    public function index(Request $request): Response
    {
        $students = $this->children($request)->map(fn (StudentProfile $student) => $this->progressFor($student))->values();

        return Inertia::render('Parent/Progress/Index', [
            'students' => $students,
            'selected' => $request->integer('student') ?: null,
        ]);
    }

    /** Session photos for one child, grouped by session. Reached from Progress only. */
    public function gallery(Request $request): Response
    {
        $children = $this->children($request);
        $student = $children->firstWhere('id', $request->integer('student')) ?? $children->first();

        $groups = $student
            ? TutoringSession::where('student_profile_id', $student->id)
                ->where('status', 'completed')
                ->whereHas('photos')
                ->with(['tutor:id,name', 'photos', 'progressNote'])
                ->orderByDesc('session_date')
                ->orderByDesc('start_time')
                ->get()
                ->map(fn (TutoringSession $s) => [
                    'id' => $s->id,
                    'subject' => $s->subject,
                    'tutor' => $s->tutor?->name,
                    'date' => $s->session_date->toDateString(),
                    'start' => substr((string) $s->start_time, 0, 5),
                    'end' => substr((string) $s->end_time, 0, 5),
                    'note' => $s->progressNote?->note,
                    'photos' => $s->photos->map(fn ($p) => ['id' => $p->id, 'url' => $p->url, 'caption' => $p->caption])->values(),
                ])
                ->values()
            : collect();

        return Inertia::render('Parent/Progress/Gallery', [
            'children' => $children->map(fn ($c) => ['id' => $c->id, 'name' => $c->student_name])->values(),
            'student' => $student ? ['id' => $student->id, 'name' => $student->student_name] : null,
            'groups' => $groups,
        ]);
    }

    private function children(Request $request): Collection
    {
        $user = $request->user();

        if ($user->role !== 'parent') {
            abort(403);
        }

        return StudentProfile::where('parent_id', $user->id)->orderBy('student_name')->get();
    }

    private function progressFor(StudentProfile $student): array
    {
        $sessions = TutoringSession::where('student_profile_id', $student->id)
            ->where('status', '!=', 'cancelled')
            ->with(['tutor:id,name', 'photos', 'progressNote', 'review:id,session_id,rating'])
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get();

        $done = $sessions->where('status', 'completed')->values();
        $hours = fn (TutoringSession $s) => RateCalculator::hours(substr((string) $s->start_time, 0, 5), substr((string) $s->end_time, 0, 5));

        // One card per subject the child has actually had, most recent first.
        $subjects = $done->groupBy('subject')->map(function (Collection $list, string $subject) use ($hours) {
            $last = $list->last();
            $noted = $list->filter(fn ($s) => $s->progressNote)->last();
            $photos = $list->flatMap(fn ($s) => $s->photos)->sortByDesc('id')->values();

            return [
                'subject' => $subject,
                'tutor' => $last->tutor?->name,
                'sessions' => $list->count(),
                'hours' => round($list->sum($hours), 1),
                'last' => $last->session_date->toDateString(),
                'note' => $noted ? ['text' => $noted->progressNote->note, 'date' => $noted->session_date->toDateString(), 'tutor' => $noted->tutor?->name] : null,
                'photos' => $photos->take(3)->map(fn ($p) => ['id' => $p->id, 'url' => $p->url, 'caption' => $p->caption])->values(),
                'photoCount' => $photos->count(),
            ];
        })->sortByDesc('last')->values();

        // Subjects that are booked but haven't had a session yet.
        $today = Carbon::now('Asia/Manila')->toDateString();
        $notStarted = $sessions
            ->whereIn('status', ['pending', 'confirmed'])
            ->filter(fn ($s) => $s->session_date->toDateString() >= $today && ! $done->contains('subject', $s->subject))
            ->groupBy('subject')
            ->map(fn (Collection $list, string $subject) => [
                'subject' => $subject,
                'tutor' => $list->first()->tutor?->name,
                'first' => $list->first()->session_date->toDateString(),
                'start' => substr((string) $list->first()->start_time, 0, 5),
            ])
            ->values();

        // Notes written from My Students before notes were tied to a session.
        $earlier = ProgressNote::where('student_profile_id', $student->id)
            ->whereNull('session_id')
            ->with('tutor:id,name')
            ->latest()
            ->take(5)
            ->get()
            ->map(fn ($n) => ['text' => $n->note, 'tutor' => $n->tutor?->name, 'date' => $n->created_at->toDateString()])
            ->values();

        $last = $done->last();

        return [
            'id' => $student->id,
            'name' => $student->student_name,
            'grade' => $student->grade_level,
            'stats' => [
                'sessions' => $done->count(),
                'hours' => round($done->sum($hours), 1),
                'subjects' => $subjects->count(),
                'last' => $last?->session_date->toDateString(),
            ],
            'subjects' => $subjects,
            'notStarted' => $notStarted,
            'earlierNotes' => $earlier,
            'milestones' => $this->milestones($done, $hours),
            'photoCount' => $done->sum(fn ($s) => $s->photos->count()),
        ];
    }

    /** Real milestones: firsts, every 5th session of a subject, hour marks and the first 5-star review. */
    private function milestones(Collection $done, callable $hours): array
    {
        $list = [];

        foreach ($done->groupBy('subject') as $subject => $sessions) {
            $sessions = $sessions->values();
            $list[] = ['title' => 'First '.$subject.' session', 'date' => $sessions[0]->session_date->toDateString()];

            foreach ([5, 10, 20] as $n) {
                if ($sessions->count() >= $n) {
                    $list[] = ['title' => $n.'th '.$subject.' session', 'date' => $sessions[$n - 1]->session_date->toDateString()];
                }
            }
        }

        $total = 0.0;
        $marks = [10, 25, 50, 100];
        foreach ($done as $session) {
            $before = $total;
            $total += $hours($session);
            foreach ($marks as $mark) {
                if ($before < $mark && $total >= $mark) {
                    $list[] = ['title' => $mark.' hours of learning', 'date' => $session->session_date->toDateString()];
                }
            }
        }

        $fiveStar = $done->first(fn ($s) => (int) $s->review?->rating === 5);
        if ($fiveStar) {
            $list[] = ['title' => 'First 5-star review', 'date' => $fiveStar->session_date->toDateString(), 'detail' => $fiveStar->subject];
        }

        return collect($list)->sortByDesc('date')->take(6)->values()->all();
    }
}
