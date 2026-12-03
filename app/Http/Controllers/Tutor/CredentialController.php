<?php

namespace App\Http\Controllers\Tutor;

use App\Http\Controllers\Controller;
use App\Models\TutorCredential;
use App\Models\TutorProfile;
use App\Support\SafeWrite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** A tutor adds, edits and removes their own certifications and experiences. */
class CredentialController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $profile = $this->profile($request);
        $data = $request->validate($this->rules(), $this->messages());

        SafeWrite::run(fn () => $profile->credentials()->create($data + [
            'sort_order' => (int) $profile->credentials()->max('sort_order') + 1,
        ]), 'This couldn’t be saved. Please try again.');

        return back()->with('status', 'credential-added');
    }

    public function update(Request $request, TutorCredential $credential): RedirectResponse
    {
        $this->own($request, $credential);
        // The form sends every field; an optional field left out means "clear it".
        $data = ['organization' => null, 'period' => null, 'details' => null]
            + $request->validate($this->rules(), $this->messages());

        SafeWrite::run(fn () => $credential->update($data), 'Your changes couldn’t be saved. Please try again.');

        return back()->with('status', 'credential-updated');
    }

    public function destroy(Request $request, TutorCredential $credential): RedirectResponse
    {
        $this->own($request, $credential);

        SafeWrite::run(fn () => $credential->delete(), 'This couldn’t be removed. Please try again.');

        return back()->with('status', 'credential-removed');
    }

    private function rules(): array
    {
        return [
            'type' => ['required', Rule::in(TutorCredential::TYPES)],
            'title' => ['required', 'string', 'max:255'],
            'organization' => ['nullable', 'string', 'max:255'],
            'period' => ['nullable', 'string', 'max:60'],
            'details' => ['nullable', 'string', 'max:1000'],
        ];
    }

    private function messages(): array
    {
        return [
            'title.required' => 'Please add a title, like the certificate or job name.',
            'period.max' => 'Keep the years short, like "2021 – Present".',
        ];
    }

    private function profile(Request $request): TutorProfile
    {
        if ($request->user()->role !== 'tutor') {
            abort(403);
        }

        return TutorProfile::firstOrCreate(['user_id' => $request->user()->id]);
    }

    private function own(Request $request, TutorCredential $credential): void
    {
        if ((int) $credential->tutor_profile_id !== (int) $this->profile($request)->id) {
            abort(403);
        }
    }
}
