<?php

use App\Models\TutorCredential;
use App\Models\TutorProfile;
use App\Models\User;
use Database\Seeders\RealTutorsSeeder;
use Illuminate\Support\Facades\DB;

function credentialTutor(): array
{
    $tutor = User::factory()->create(['role' => 'tutor']);
    $profile = TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true]);

    return [$tutor, $profile];
}

test('a tutor can add, edit and remove a certification', function () {
    [$tutor, $profile] = credentialTutor();

    $this->actingAs($tutor)->post(route('tutor.credentials.store'), [
        'type' => 'certification',
        'title' => 'TEFL Certificate',
        'organization' => 'TEFL Org',
        'period' => '2020',
    ])->assertSessionHasNoErrors();

    $item = TutorCredential::firstOrFail();
    expect($item->tutor_profile_id)->toBe($profile->id);

    $this->actingAs($tutor)->patch(route('tutor.credentials.update', $item), [
        'type' => 'award',
        'title' => 'Best Tutor',
        'period' => '2021 – Present',
    ])->assertSessionHasNoErrors();

    expect($item->fresh()->title)->toBe('Best Tutor')
        ->and($item->fresh()->type)->toBe('award')
        ->and($item->fresh()->organization)->toBeNull();

    $this->actingAs($tutor)->delete(route('tutor.credentials.destroy', $item))->assertSessionHasNoErrors();

    expect(TutorCredential::count())->toBe(0);
});

test('a title and a known type are required', function () {
    [$tutor] = credentialTutor();

    $this->actingAs($tutor)->post(route('tutor.credentials.store'), ['type' => 'hobby', 'title' => ''])
        ->assertSessionHasErrors(['type', 'title']);

    expect(TutorCredential::count())->toBe(0);
});

test('a tutor cannot change another tutor\'s items, and parents cannot add any', function () {
    [, $profile] = credentialTutor();
    $item = $profile->credentials()->create(['type' => 'experience', 'title' => 'Mine']);
    [$other] = credentialTutor();

    $this->actingAs($other)->patch(route('tutor.credentials.update', $item), ['type' => 'experience', 'title' => 'Hacked'])->assertForbidden();
    $this->actingAs($other)->delete(route('tutor.credentials.destroy', $item))->assertForbidden();
    $this->actingAs(User::factory()->create(['role' => 'parent']))
        ->post(route('tutor.credentials.store'), ['type' => 'experience', 'title' => 'X'])->assertForbidden();

    expect($item->fresh()->title)->toBe('Mine');
});

test('the tutor\'s own profile lists their items; parents still don\'t see them', function () {
    [$tutor, $profile] = credentialTutor();
    $profile->credentials()->create(['type' => 'education', 'title' => 'BS Psychology', 'period' => '2025']);

    $this->actingAs($tutor)->get(route('tutor.profile.edit'))
        ->assertInertia(fn ($page) => $page->where('profile.credentials.0.title', 'BS Psychology'));

    $this->actingAs(User::factory()->create(['role' => 'parent']))->get(route('tutors.show', $profile))
        ->assertInertia(fn ($page) => $page->missing('tutor.credentials')->missing('tutor.experience'));
});

test('certifications live in their own table with a foreign key to the tutor', function () {
    $keys = collect(DB::select('PRAGMA foreign_key_list(tutor_credentials)'))->mapWithKeys(fn ($k) => [$k->from => $k->table]);

    expect($keys->get('tutor_profile_id'))->toBe('tutor_profiles')
        ->and(collect(DB::select('PRAGMA table_info(tutor_profiles)'))->pluck('name'))->not->toContain('experience');
});

test('the sample tutors get their certifications and experiences as rows', function () {
    $this->seed(RealTutorsSeeder::class);

    $glenn = TutorProfile::whereHas('user', fn ($q) => $q->where('email', 'glenn.pila@hkat.test'))->firstOrFail();
    $award = $glenn->credentials()->where('type', 'award')->where('title', 'like', 'Luna Galleria%')->firstOrFail();

    expect($glenn->credentials()->count())->toBe(4)
        ->and($award->period)->toBe('2022 – 2023');
});
