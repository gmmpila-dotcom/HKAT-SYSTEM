<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TutorProfile;
use Illuminate\Http\RedirectResponse;

/**
 * Verify / un-verify a tutor. Listing, adding and editing tutors live in
 * TutorDirectoryController (the Tutors page and its pop-ups).
 */
class TutorController extends Controller
{
    public function toggleVerified(TutorProfile $tutorProfile): RedirectResponse
    {
        if (auth()->user()->role !== 'admin') {
            abort(403);
        }

        $tutorProfile->is_verified = ! $tutorProfile->is_verified;
        $tutorProfile->save();

        // A full sentence, so the global toast shows it as is.
        return redirect()->back()->with('status', $tutorProfile->is_verified
            ? 'Tutor verified. Parents can now book them.'
            : 'Verification removed. The tutor is hidden from booking.');
    }
}
