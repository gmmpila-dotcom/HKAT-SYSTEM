<?php

use App\Models\ProgressNote;
use App\Models\SessionPhoto;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('local');
});

function wrapUpSetup(string $status = 'completed', string $subject = 'Drawing'): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mika', 'grade_level' => 'Grade 4']);

    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => $subject,
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->subDay()->toDateString(),
        'start_time' => '14:00',
        'end_time' => '16:00',
        'rate_applied' => 1200,
        'status' => $status,
    ]);

    return [$parent, $tutor, $student, $session];
}

function fakePhoto(string $name = 'work.jpg'): UploadedFile
{
    return UploadedFile::fake()->create($name, 200, 'image/jpeg');
}

test('a tutor adds a note and photos to their completed session', function () {
    [$parent, $tutor, , $session] = wrapUpSetup();

    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), [
        'note' => 'Great shading on the fruit bowl.',
        'photos' => [fakePhoto('a.jpg'), fakePhoto('b.jpg')],
        'captions' => ['Fruit bowl', 'Shading practice'],
    ])->assertSessionHasNoErrors();

    $note = ProgressNote::firstOrFail();
    expect($note->session_id)->toBe($session->id)
        ->and($note->note)->toBe('Great shading on the fruit bowl.');

    $photos = SessionPhoto::orderBy('id')->get();
    expect($photos)->toHaveCount(2)
        ->and($photos[0]->caption)->toBe('Fruit bowl');
    Storage::disk('local')->assertExists($photos[0]->path);
    expect($parent->notifications()->count())->toBe(1);
});

test('saving again updates the same note instead of adding another', function () {
    [, $tutor, , $session] = wrapUpSetup();

    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), ['note' => 'First']);
    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), ['note' => 'Edited']);

    expect(ProgressNote::count())->toBe(1)
        ->and(ProgressNote::first()->note)->toBe('Edited');
});

test('a tutor cannot wrap up another tutor\'s session', function () {
    [, , , $session] = wrapUpSetup();
    $other = User::factory()->create(['role' => 'tutor']);

    $this->actingAs($other)
        ->post(route('tutor.sessions.wrap-up', $session), ['note' => 'Hi'])
        ->assertForbidden();
});

test('notes and photos are only for completed sessions', function () {
    [, $tutor, , $session] = wrapUpSetup('pending');

    $this->actingAs($tutor)
        ->post(route('tutor.sessions.wrap-up', $session), ['note' => 'Too early'])
        ->assertSessionHasErrors('note');

    expect(ProgressNote::count())->toBe(0);
});

test('a session can have at most six photos', function () {
    [, $tutor, , $session] = wrapUpSetup();

    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), [
        'photos' => array_map(fn ($i) => fakePhoto($i.'.jpg'), range(1, 7)),
    ])->assertSessionHasErrors('photos');

    expect(SessionPhoto::count())->toBe(0);
});

test('only image files are accepted', function () {
    [, $tutor, , $session] = wrapUpSetup();

    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), [
        'photos' => [UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf')],
    ])->assertSessionHasErrors('photos.0');

    expect(SessionPhoto::count())->toBe(0);
});

test('only the parent, the session tutor and the admin can open a photo', function () {
    [$parent, $tutor, , $session] = wrapUpSetup();
    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), ['photos' => [fakePhoto()]]);
    $photo = SessionPhoto::firstOrFail();

    $this->actingAs($parent)->get(route('session-photos.show', $photo))->assertOk();
    $this->actingAs($tutor)->get(route('session-photos.show', $photo))->assertOk();
    $this->actingAs(User::factory()->create(['role' => 'admin']))->get(route('session-photos.show', $photo))->assertOk();

    $this->actingAs(User::factory()->create(['role' => 'parent']))->get(route('session-photos.show', $photo))->assertForbidden();
    $this->actingAs(User::factory()->create(['role' => 'tutor']))->get(route('session-photos.show', $photo))->assertForbidden();
});

test('a tutor can remove a photo, which deletes the file too', function () {
    [, $tutor, , $session] = wrapUpSetup();
    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), ['photos' => [fakePhoto()]]);
    $photo = SessionPhoto::firstOrFail();

    $this->actingAs($tutor)->delete(route('tutor.session-photos.destroy', $photo))->assertSessionHasNoErrors();

    expect(SessionPhoto::count())->toBe(0);
    Storage::disk('local')->assertMissing($photo->path);
});

test('progress shows each subject with its own note and photos only', function () {
    [$parent, $tutor, $student, $drawing] = wrapUpSetup('completed', 'Drawing');
    $math = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->subDays(2)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 300,
        'status' => 'completed',
    ]);

    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $drawing), ['note' => 'Drawing note', 'photos' => [fakePhoto()]]);
    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $math), ['note' => 'Math note']);

    $this->actingAs($parent)
        ->get(route('parent.progress.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/Progress/Index')
            ->where('students.0.stats.sessions', 2)
            ->where('students.0.subjects.0.subject', 'Drawing')
            ->where('students.0.subjects.0.note.text', 'Drawing note')
            ->where('students.0.subjects.0.photoCount', 1)
            ->where('students.0.subjects.1.subject', 'Math')
            ->where('students.0.subjects.1.note.text', 'Math note')
            ->where('students.0.subjects.1.photoCount', 0));
});

test('the gallery lists photos by session for the parent\'s own child', function () {
    [$parent, $tutor, $student, $session] = wrapUpSetup();
    $this->actingAs($tutor)->post(route('tutor.sessions.wrap-up', $session), ['note' => 'Nice', 'photos' => [fakePhoto(), fakePhoto('b.jpg')]]);

    $this->actingAs($parent)
        ->get(route('parent.progress.gallery', ['student' => $student->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/Progress/Gallery')
            ->has('groups', 1)
            ->has('groups.0.photos', 2)
            ->where('groups.0.note', 'Nice'));
});

test('session notes and photos are linked by foreign keys', function () {
    $notes = collect(DB::select('PRAGMA foreign_key_list(progress_notes)'))->mapWithKeys(fn ($k) => [$k->from => $k->table]);
    $photos = collect(DB::select('PRAGMA foreign_key_list(session_photos)'))->mapWithKeys(fn ($k) => [$k->from => $k->table]);

    expect($notes->get('session_id'))->toBe('tutoring_sessions')
        ->and($photos->get('session_id'))->toBe('tutoring_sessions')
        ->and($photos->get('tutor_id'))->toBe('users');
});
