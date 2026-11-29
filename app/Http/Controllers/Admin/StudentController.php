<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    /**
     * A session counts as "current" when it is upcoming or happened within this many days.
     * The system has no packages yet, so recent activity stands in for the active enrollment.
     */
    public const CURRENT_WINDOW_DAYS = 30;

    public function index(Request $request): Response
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }

        $cutoff = today()->subDays(self::CURRENT_WINDOW_DAYS);

        $students = StudentProfile::with([
            'parent:id,name,phone',
            'sessions' => fn ($query) => $query->with('tutor:id,name')->orderByDesc('session_date'),
        ])
            ->orderBy('student_name')
            ->get()
            ->map(function (StudentProfile $student) use ($cutoff): array {
                $active = $student->sessions->where('status', '!=', 'cancelled');
                $current = $active->filter(fn (TutoringSession $s) => $s->session_date->gte($cutoff));

                $tutors = $current
                    ->groupBy('tutor_id')
                    ->map(fn (Collection $sessions): array => [
                        'id' => $sessions->first()->tutor_id,
                        'name' => $sessions->first()->tutor?->name ?? 'Unassigned',
                        'subjects' => $sessions->pluck('subject')->unique()->values()->all(),
                        'completed' => $sessions->where('status', 'completed')->count(),
                        'total' => $sessions->count(),
                    ])
                    ->values()
                    ->all();

                return [
                    'id' => $student->id,
                    'name' => $student->student_name,
                    'grade' => $student->grade_level,
                    'subjects' => $current->pluck('subject')->unique()->values()->all(),
                    'tutors' => $tutors,
                    'completed' => $current->where('status', 'completed')->count(),
                    'total' => $current->count(),
                    'history_count' => $student->sessions->count(),
                    'last_session' => $active->first()?->session_date?->toDateString(),
                    'parent' => $student->parent?->name,
                    'phone' => $student->parent?->phone,
                ];
            })
            ->values();

        return Inertia::render('Admin/Students/Index', [
            'students' => $students,
            'windowDays' => self::CURRENT_WINDOW_DAYS,
        ]);
    }
}
