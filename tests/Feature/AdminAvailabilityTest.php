<?php

use App\Models\TutorProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function availTutor(): TutorProfile
{
    $user = User::factory()->create(['role' => 'tutor']);

    return TutorProfile::create(['user_id' => $user->id, 'is_verified' => true]);
}

test('an admin can edit any tutor availability', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $profile = availTutor();

    $this->actingAs($admin)
        ->put(route('admin.tutors.availability.update', $profile), ['availability' => ['mon' => ['10:00', '09:00', '09:00'], 'tue' => []]])
        ->assertSessionHasNoErrors();

    $saved = json_decode(DB::table('tutor_profiles')->where('id', $profile->id)->value('availability'), true);
    expect($saved['mon'])->toBe(['09:00', '10:00']);
    expect($saved['tue'])->toBe([]);
});

test('availability must use hourly times', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $profile = availTutor();

    $this->actingAs($admin)
        ->put(route('admin.tutors.availability.update', $profile), ['availability' => ['mon' => ['9am']]])
        ->assertSessionHasErrors();
});

test('only admins can edit availability this way', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $profile = availTutor();

    $this->actingAs($tutor)
        ->put(route('admin.tutors.availability.update', $profile), ['availability' => ['mon' => ['09:00']]])
        ->assertForbidden();
});