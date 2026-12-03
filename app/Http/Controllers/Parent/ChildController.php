<?php

namespace App\Http\Controllers\Parent;

use App\Http\Controllers\Controller;
use App\Models\StudentProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use App\Support\SafeWrite;
use Carbon\Carbon;

class ChildController extends Controller
{
    public const GRADES = ['Kinder', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'];

    public function index(Request $request): Response
    {
        $this->parentOnly($request);

        $today = Carbon::now('Asia/Manila')->toDateString();

        $children = StudentProfile::where('parent_id', $request->user()->id)
            ->withCount('sessions')
            ->with(['sessions' => fn ($q) => $q->where('status', '!=', 'cancelled')->with('tutor:id,name')->orderBy('session_date')->orderBy('start_time')])
            ->orderBy('id')
            ->get()
            ->map(function (StudentProfile $child) use ($today) {
                $next = $child->sessions
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->first(fn ($s) => $s->session_date->toDateString() >= $today);

                return [
                    'id' => $child->id,
                    'student_name' => $child->student_name,
                    'grade_level' => $child->grade_level,
                    'birthdate' => $child->birthdate?->toDateString(),
                    'age' => $child->birthdate ? (int) floor($child->birthdate->diffInYears(Carbon::now('Asia/Manila'))) : null,
                    'notes' => $child->notes,
                    'sessions_count' => $child->sessions_count,
                    // Each tutor once, with the subjects they teach this child.
                    'tutors' => $child->sessions->groupBy('tutor_id')->map(fn ($list) => [
                        'name' => $list->first()->tutor?->name,
                        'subjects' => $list->pluck('subject')->unique()->values()->all(),
                    ])->values(),
                    'next' => $next ? ['date' => $next->session_date->toDateString(), 'start' => substr((string) $next->start_time, 0, 5), 'subject' => $next->subject] : null,
                ];
            });

        return Inertia::render('Parent/Children', [
            'children' => $children,
            'grades' => self::GRADES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->parentOnly($request);

        $data = $request->validate($this->rules(), $this->messages());

        SafeWrite::run(fn () => StudentProfile::create(['parent_id' => $request->user()->id] + $data), 'Your child’s profile couldn’t be saved. Please try again.');

        return back()->with('status', 'child-added');
    }

    public function update(Request $request, StudentProfile $studentProfile): RedirectResponse
    {
        $this->parentOnly($request);

        if ((int) $studentProfile->parent_id !== (int) $request->user()->id) {
            abort(403);
        }

        $data = $request->validate($this->rules(), $this->messages());

        SafeWrite::run(fn () => $studentProfile->update($data), 'Your changes couldn’t be saved. Please try again.');

        return back()->with('status', 'child-updated');
    }

    /**
     * A child can be removed only while they have no booked sessions. Sessions,
     * payments and reviews are the center's records, and deleting the child would
     * delete them too (the foreign keys cascade), so that is refused with a reason.
     */
    public function destroy(Request $request, StudentProfile $studentProfile): RedirectResponse
    {
        $this->parentOnly($request);

        if ((int) $studentProfile->parent_id !== (int) $request->user()->id) {
            abort(403);
        }

        if ($studentProfile->sessions()->exists()) {
            throw ValidationException::withMessages([
                'child' => $studentProfile->student_name.' has booked sessions, so their profile can’t be removed. Their sessions and payments are kept for your records.',
            ]);
        }

        SafeWrite::run(fn () => $studentProfile->delete(), 'The child’s profile couldn’t be removed. Please try again.');

        return back()->with('status', 'child-removed');
    }

    private function rules(): array
    {
        return [
            'student_name' => ['required', 'string', 'max:255'],
            'grade_level' => ['required', Rule::in(self::GRADES)],
            'birthdate' => ['nullable', 'date_format:Y-m-d', 'before:today', 'after:2000-01-01'],
            // Shown to this child's tutors only (My Students).
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    private function messages(): array
    {
        return [
            'birthdate.before' => 'The birthday must be in the past.',
            'birthdate.after' => 'Please check the birthday.',
            'notes.max' => 'Notes for tutors can be up to 500 characters.',
        ];
    }

    private function parentOnly(Request $request): void
    {
        if ($request->user()->role !== 'parent') {
            abort(403);
        }
    }
}