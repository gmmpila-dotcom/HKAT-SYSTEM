<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TutorProfile;
use App\Notifications\SessionStatusNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TutorAvailabilityController extends Controller
{
    private const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

    public function update(Request $request, TutorProfile $tutorProfile): RedirectResponse
    {
        if ($request->user()->role !== 'admin') {
            abort(403);
        }

        $rules = ['availability' => ['required', 'array']];
        foreach (self::DAYS as $day) {
            $rules['availability.'.$day] = ['nullable', 'array'];
            $rules['availability.'.$day.'.*'] = ['string', 'regex:/^([01]\d|2[0-3]):00$/'];
        }
        $request->validate($rules);

        $week = [];
        foreach (self::DAYS as $day) {
            $slots = array_values(array_unique((array) $request->input('availability.'.$day, [])));
            sort($slots);
            $week[$day] = $slots;
        }

        DB::table('tutor_profiles')->where('id', $tutorProfile->id)->update([
            'availability' => json_encode($week),
            'updated_at' => now(),
        ]);

        $tutorProfile->user?->notify(new SessionStatusNotification(
            'Availability updated',
            'The studio updated your weekly availability.',
            route('tutor.profile.edit', ['focus' => 'availability']),
        ));

        return back()->with('status', 'availability-saved');
    }
}