<?php

use App\Models\StudentProfile;
use App\Models\TutorProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;

test('the public tutor profile shows availability, portfolio and review count', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $profile = TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true, 'bio' => 'Hi']);
    DB::table('tutor_profiles')->where('id', $profile->id)->update([
        'availability' => json_encode(['mon' => ['09:00']]),
        'portfolio' => json_encode([['path' => '/images/portfolio/x.jpg', 'title' => 'Mural', 'tag' => 'Art']]),
    ]);

    $this->actingAs(User::factory()->create(['role' => 'parent']))->get(route('tutors.show', $profile))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('TutorProfile')
            ->where('tutor.availability.mon', ['09:00'])
            ->has('tutor.portfolio', 1)
            ->where('tutor.review_count', 0));
});

test('the booking pop-up gets the tutor profile as JSON, without studio-only details', function () {
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Ana Cruz']);
    $profile = TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true, 'bio' => 'Hi', 'years_experience' => '5']);

    $this->actingAs(User::factory()->create(['role' => 'parent']))->getJson(route('tutors.show', $profile))
        ->assertOk()
        ->assertJsonPath('tutor.name', 'Ana Cruz')
        ->assertJsonPath('tutor.bio', 'Hi')
        ->assertJsonPath('tutor.review_count', 0)
        ->assertJsonMissingPath('tutor.credentials')
        ->assertJsonMissingPath('tutor.years_experience');
});

test('an unverified tutor profile is not public', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $profile = TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => false]);

    $this->actingAs(User::factory()->create(['role' => 'parent']))->get(route('tutors.show', $profile))->assertNotFound();
});

test('the old parent gallery and single-child profile pages are retired', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)->get('/parent/gallery')->assertNotFound();
    $this->actingAs($parent)->get('/parent/profile')->assertNotFound();

    // Visiting the old profile page no longer creates a blank child.
    expect(StudentProfile::where('parent_id', $parent->id)->count())->toBe(0);
});
