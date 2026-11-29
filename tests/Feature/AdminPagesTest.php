<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;

function seedAdminPageData(): void
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true]);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Page Student',
        'grade_level' => 'Grade 3',
    ]);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 250,
        'status' => 'pending',
    ]);
    Payment::create(['session_id' => $session->id, 'amount' => 250, 'status' => 'pending']);
}

test('the admin schedule lists this week sessions and tutors', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    seedAdminPageData();

    $this->actingAs($admin)
        ->get(route('admin.schedule.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Schedule/Index')
            ->has('sessions', 1)
            ->has('tutors', 1));
});

test('the admin students directory lists enrolled students', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    seedAdminPageData();

    $this->actingAs($admin)
        ->get(route('admin.students.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Students/Index')
            ->has('students', 1));
});

test('the admin payments page returns invoices, charts and the rate card', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    seedAdminPageData();

    $this->actingAs($admin)
        ->get(route('admin.payments.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Payments/Index')
            ->has('payments', 1)
            ->has('charts.week.labels', 5)
            ->has('rates'));
});

test('non-admins cannot open the admin schedule, students or payments pages', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    foreach (['admin.schedule.index', 'admin.students.index', 'admin.payments.index'] as $name) {
        $this->actingAs($parent)->get(route($name))->assertForbidden();
    }
});
function bookFor(StudentProfile $student, User $tutor, string $subject, string $date, string $status): TutoringSession
{
    return TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => $subject,
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => $date,
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 250,
        'status' => $status,
    ]);
}

test('the admin students directory groups current sessions by tutor and leaves old ones in history', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $ana = User::factory()->create(['role' => 'tutor', 'name' => 'Ana Tutor']);
    $ben = User::factory()->create(['role' => 'tutor', 'name' => 'Ben Tutor']);
    $old = User::factory()->create(['role' => 'tutor', 'name' => 'Old Tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Gil', 'grade_level' => '5']);

    bookFor($student, $ana, 'Math', now()->subDays(3)->toDateString(), 'completed');
    bookFor($student, $ana, 'Science', now()->addDays(2)->toDateString(), 'pending');
    bookFor($student, $ben, 'English', now()->subDays(10)->toDateString(), 'completed');
    bookFor($student, $ben, 'English', now()->addDays(1)->toDateString(), 'cancelled');
    bookFor($student, $old, 'Drawing', now()->subDays(90)->toDateString(), 'completed');

    $this->actingAs($admin)
        ->get(route('admin.students.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Students/Index')
            ->has('students', 1)
            ->where('students.0.subjects', ['Science', 'Math', 'English'])
            ->where('students.0.completed', 2)
            ->where('students.0.total', 3)
            ->where('students.0.history_count', 5)
            ->has('students.0.tutors', 2)
            ->where('students.0.tutors.0.name', 'Ana Tutor')
            ->where('students.0.tutors.0.subjects', ['Science', 'Math'])
            ->where('students.0.tutors.0.completed', 1)
            ->where('students.0.tutors.0.total', 2)
            ->where('students.0.tutors.1.name', 'Ben Tutor')
            ->where('students.0.tutors.1.total', 1));
});

test('a student with only old sessions has no current tutor but keeps the last session date', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Nina', 'grade_level' => '2']);
    $date = now()->subDays(60)->toDateString();
    bookFor($student, $tutor, 'Math', $date, 'completed');

    $this->actingAs($admin)
        ->get(route('admin.students.index'))
        ->assertInertia(fn ($page) => $page
            ->has('students.0.tutors', 0)
            ->where('students.0.total', 0)
            ->where('students.0.last_session', $date));
});

test('the booked sessions page can be filtered to one student', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $gil = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Gil', 'grade_level' => '5']);
    $leo = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => '7']);
    bookFor($gil, $tutor, 'Math', now()->toDateString(), 'pending');
    bookFor($gil, $tutor, 'Math', now()->subDays(90)->toDateString(), 'completed');
    bookFor($leo, $tutor, 'English', now()->toDateString(), 'pending');

    $this->actingAs($admin)
        ->get(route('admin.sessions.index', ['student' => $gil->id]))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Sessions/Index')
            ->has('sessions', 2)
            ->where('studentFilter.name', 'Gil'));

    $this->actingAs($admin)
        ->get(route('admin.sessions.index'))
        ->assertInertia(fn ($page) => $page
            ->has('sessions', 3)
            ->where('studentFilter', null));
});
