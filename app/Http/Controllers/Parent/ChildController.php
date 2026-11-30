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

class ChildController extends Controller
{
    public const GRADES = ['Kinder', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'];

    public function index(Request $request): Response
    {
        $this->parentOnly($request);

        return Inertia::render('Parent/Children', [
            'children' => StudentProfile::where('parent_id', $request->user()->id)->withCount('sessions')->orderBy('id')->get(['id', 'student_name', 'grade_level']),
            'grades' => self::GRADES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->parentOnly($request);

        $data = $request->validate([
            'student_name' => ['required', 'string', 'max:255'],
            'grade_level' => ['required', Rule::in(self::GRADES)],
        ]);

        SafeWrite::run(fn () => StudentProfile::create(['parent_id' => $request->user()->id] + $data), 'Your child’s profile couldn’t be saved. Please try again.');

        return back()->with('status', 'child-added');
    }

    public function update(Request $request, StudentProfile $studentProfile): RedirectResponse
    {
        $this->parentOnly($request);

        if ((int) $studentProfile->parent_id !== (int) $request->user()->id) {
            abort(403);
        }

        $data = $request->validate([
            'student_name' => ['required', 'string', 'max:255'],
            'grade_level' => ['required', Rule::in(self::GRADES)],
        ]);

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

    private function parentOnly(Request $request): void
    {
        if ($request->user()->role !== 'parent') {
            abort(403);
        }
    }
}