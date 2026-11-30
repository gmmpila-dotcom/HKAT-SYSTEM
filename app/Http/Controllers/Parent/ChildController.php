<?php

namespace App\Http\Controllers\Parent;

use App\Http\Controllers\Controller;
use App\Models\StudentProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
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
            'children' => StudentProfile::where('parent_id', $request->user()->id)->orderBy('id')->get(['id', 'student_name', 'grade_level']),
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

    private function parentOnly(Request $request): void
    {
        if ($request->user()->role !== 'parent') {
            abort(403);
        }
    }
}