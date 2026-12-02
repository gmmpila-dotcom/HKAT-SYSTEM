<?php

use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;

function startTimeBooking(string $start, string $end): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);

    TutorProfile::create([
        'user_id' => $tutor->id,
        'specializations' => ['Math'],
        'is_verified' => true,
    ]);

    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Mika',
        'grade_level' => 'Grade 4',
    ]);

    return [$parent, [
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDay()->toDateString(),
        'start_time' => $start,
        'end_time' => $end,
    ]];
}

test('a booking can start on any whole hour from 7:00 AM to 8:00 PM', function (string $start, string $end) {
    [$parent, $booking] = startTimeBooking($start, $end);

    $this->actingAs($parent)
        ->post(route('parent.booking.store'), $booking)
        ->assertSessionHasNoErrors();

    expect(TutoringSession::count())->toBe(1);
})->with([
    'first hour' => ['07:00', '08:00'],
    'afternoon' => ['15:00', '16:00'],
    'last hour' => ['20:00', '21:00'],
]);

test('a booking that does not start on a whole hour is refused', function (string $start, string $end) {
    [$parent, $booking] = startTimeBooking($start, $end);

    $this->actingAs($parent)
        ->post(route('parent.booking.store'), $booking)
        ->assertSessionHasErrors('start_time');

    expect(TutoringSession::count())->toBe(0);
})->with([
    'odd minutes' => ['12:35', '13:35'],
    'half past' => ['09:30', '10:30'],
    'too early' => ['06:00', '07:00'],
    'too late' => ['21:00', '22:00'],
]);
