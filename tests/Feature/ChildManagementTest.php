<?php

use App\Models\StudentProfile;
use App\Models\User;

test('a parent can add a child with a valid grade', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)
        ->post(route('parent.children.store'), ['student_name' => 'Tayler', 'grade_level' => 'Grade 3'])
        ->assertSessionHasNoErrors();

    expect(StudentProfile::where('parent_id', $parent->id)->where('student_name', 'Tayler')->exists())->toBeTrue();
});

test('a grade the price list cannot read is rejected', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)
        ->post(route('parent.children.store'), ['student_name' => 'Tayler', 'grade_level' => 'banana'])
        ->assertSessionHasErrors('grade_level');

    expect(StudentProfile::count())->toBe(0);
});

test('a parent can edit only their own child', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $other = User::factory()->create(['role' => 'parent']);
    $mine = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mine', 'grade_level' => 'Grade 2']);
    $theirs = StudentProfile::create(['parent_id' => $other->id, 'student_name' => 'Theirs', 'grade_level' => 'Grade 2']);

    $this->actingAs($parent)->patch(route('parent.children.update', $mine), ['student_name' => 'Renamed', 'grade_level' => 'Grade 4'])->assertSessionHasNoErrors();
    expect($mine->refresh()->student_name)->toBe('Renamed');
    expect($mine->grade_level)->toBe('Grade 4');

    $this->actingAs($parent)->patch(route('parent.children.update', $theirs), ['student_name' => 'Hacked', 'grade_level' => 'Grade 4'])->assertForbidden();
    expect($theirs->refresh()->student_name)->toBe('Theirs');
});

test('only parents can manage children', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);

    $this->actingAs($tutor)->post(route('parent.children.store'), ['student_name' => 'X', 'grade_level' => 'Grade 1'])->assertForbidden();
});
test('a parent can remove their own child who has no sessions', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $child = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => 'Grade 3']);

    $this->actingAs($parent)->delete(route('parent.children.destroy', $child))->assertSessionHasNoErrors();

    expect(StudentProfile::find($child->id))->toBeNull();
});

test('a child with booked sessions cannot be removed and the reason is shown', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $child = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mika', 'grade_level' => 'Grade 4']);
    \App\Models\TutoringSession::create([
        'student_profile_id' => $child->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->toDateString(), 'start_time' => '09:00', 'end_time' => '10:00',
        'rate_applied' => 300, 'status' => 'pending',
    ]);

    $this->actingAs($parent)->from(route('parent.children.index'))
        ->delete(route('parent.children.destroy', $child))
        ->assertSessionHasErrors('child');

    expect(StudentProfile::find($child->id))->not->toBeNull();
});

test('a parent cannot remove another parent child', function () {
    $owner = User::factory()->create(['role' => 'parent']);
    $other = User::factory()->create(['role' => 'parent']);
    $child = StudentProfile::create(['parent_id' => $owner->id, 'student_name' => 'Nina', 'grade_level' => 'Grade 2']);

    $this->actingAs($other)->delete(route('parent.children.destroy', $child))->assertForbidden();

    expect(StudentProfile::find($child->id))->not->toBeNull();
});

test('the children page says which children have sessions', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => 'Grade 3']);

    $this->actingAs($parent)->get(route('parent.children.index'))
        ->assertInertia(fn ($page) => $page->where('children.0.sessions_count', 0));
});

test('a parent can save a birthday and notes for tutors', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $child = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Wilbert', 'grade_level' => 'Grade 4']);

    $this->actingAs($parent)->patch(route('parent.children.update', $child), [
        'student_name' => 'Wilbert',
        'grade_level' => 'Grade 4',
        'birthdate' => now()->subYears(9)->subMonth()->toDateString(),
        'notes' => 'Shy at first. Allergic to peanuts.',
    ])->assertSessionHasNoErrors();

    $child->refresh();
    expect($child->notes)->toBe('Shy at first. Allergic to peanuts.')
        ->and($child->birthdate)->not->toBeNull();

    $this->actingAs($parent)->get(route('parent.children.index'))
        ->assertInertia(fn ($page) => $page
            ->where('children.0.age', 9)
            ->where('children.0.notes', 'Shy at first. Allergic to peanuts.'));
});

test('a birthday in the future or notes over 500 characters are refused', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)->post(route('parent.children.store'), [
        'student_name' => 'Leo',
        'grade_level' => 'Grade 7',
        'birthdate' => now()->addDay()->toDateString(),
        'notes' => str_repeat('a', 501),
    ])->assertSessionHasErrors(['birthdate', 'notes']);

    expect(StudentProfile::count())->toBe(0);
});

test('the children page lists each child\'s tutors and next session', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Adrique Aldana']);
    $child = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Wilbert', 'grade_level' => 'Grade 4']);

    \App\Models\TutoringSession::create([
        'student_profile_id' => $child->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->addDays(3)->toDateString(), 'start_time' => '15:00',
        'end_time' => '16:00', 'rate_applied' => 300, 'status' => 'pending',
    ]);

    $this->actingAs($parent)->get(route('parent.children.index'))
        ->assertInertia(fn ($page) => $page
            ->where('children.0.tutors.0.name', 'Adrique Aldana')
            ->where('children.0.tutors.0.subjects', ['Math'])
            ->where('children.0.next.subject', 'Math'));
});

test('book for a child picks that child, but only the parent\'s own', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $mine = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Wilbert', 'grade_level' => 'Grade 4']);
    $other = StudentProfile::create(['parent_id' => User::factory()->create(['role' => 'parent'])->id, 'student_name' => 'Other', 'grade_level' => 'Grade 2']);

    $this->actingAs($parent)->get(route('parent.booking.create', ['child' => $mine->id]))
        ->assertInertia(fn ($page) => $page->where('childId', $mine->id));

    $this->actingAs($parent)->get(route('parent.booking.create', ['child' => $other->id]))
        ->assertInertia(fn ($page) => $page->where('childId', null));
});

test('the child\'s tutors see the parent\'s notes on My Students', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $child = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Wilbert', 'grade_level' => 'Grade 4', 'notes' => 'Allergic to peanuts.']);

    \App\Models\TutoringSession::create([
        'student_profile_id' => $child->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
        'location_type' => 'onsite', 'session_date' => now()->addDays(3)->toDateString(), 'start_time' => '15:00',
        'end_time' => '16:00', 'rate_applied' => 300, 'status' => 'pending',
    ]);

    $this->actingAs($tutor)->get(route('tutor.students.index'))
        ->assertInertia(fn ($page) => $page->where('students.0.notesForTutors', 'Allergic to peanuts.'));
});
