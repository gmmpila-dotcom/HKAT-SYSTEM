<?php

use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;

test('a tutor sees only their own students with parent contact and subjects', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true]);
    $parent = User::factory()->create(['role' => 'parent', 'phone' => '+63 917 402 1188']);
    $mine = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'My Student', 'grade_level' => 'Grade 3']);
    StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Other Student', 'grade_level' => 'Grade 5']);

    TutoringSession::create([
        'student_profile_id' => $mine->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDay()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 250,
        'status' => 'pending',
    ]);

    $this->actingAs($tutor)
        ->get(route('tutor.students.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Tutor/Students/Index')
            ->has('students', 1)
            ->where('students.0.name', 'My Student')
            ->where('students.0.parent.phone', '+63 917 402 1188')
            ->where('students.0.subjects', ['Math'])
            ->where('students.0.next.subject', 'Math'));
});

test('only tutors can open the students directory', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)->get(route('tutor.students.index'))->assertForbidden();
});
test('my students shows finished sessions by subject and which ones need a note', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $parent = User::factory()->create(['role' => 'parent']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mika', 'grade_level' => 'Grade 4']);

    $make = fn (string $subject, int $daysAgo) => TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => $subject,
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->subDays($daysAgo)->toDateString(),
        'start_time' => '15:00',
        'end_time' => '16:00',
        'rate_applied' => 300,
        'status' => 'completed',
    ]);

    $noted = $make('Math', 7);
    $make('Math', 1);
    $make('Drawing', 3);
    \App\Models\ProgressNote::create(['student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'session_id' => $noted->id, 'note' => 'Good work']);

    $this->actingAs($tutor)
        ->get(route('tutor.students.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('needsTotal', 2)
            ->where('students.0.stats.sessions', 3)
            ->has('students.0.needsNote', 2)
            ->where('students.0.subjectCards.0.subject', 'Math')
            ->where('students.0.subjectCards.0.sessions', 2)
            ->where('students.0.subjectCards.0.note.text', 'Good work')
            ->where('students.0.subjectCards.1.subject', 'Drawing')
            ->where('students.0.subjectCards.1.note', null));
});

test('another tutor\'s sessions and notes are not shown', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $other = User::factory()->create(['role' => 'tutor']);
    $parent = User::factory()->create(['role' => 'parent']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mika', 'grade_level' => 'Grade 4']);

    foreach ([$tutor, $other] as $who) {
        TutoringSession::create([
            'student_profile_id' => $student->id,
            'tutor_id' => $who->id,
            'subject' => $who->is($tutor) ? 'Math' : 'Science',
            'session_type' => '1on1',
            'location_type' => 'onsite',
            'session_date' => now()->subDay()->toDateString(),
            'start_time' => '09:00',
            'end_time' => '10:00',
            'rate_applied' => 300,
            'status' => 'completed',
        ]);
    }

    $this->actingAs($tutor)
        ->get(route('tutor.students.index'))
        ->assertInertia(fn ($page) => $page
            ->where('students.0.subjects', ['Math'])
            ->has('students.0.subjectCards', 1));
});
