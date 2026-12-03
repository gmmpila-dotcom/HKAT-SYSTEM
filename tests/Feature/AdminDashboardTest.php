<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;

test('the admin dashboard shows pending requests and stats to admins', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $tutor->id, 'is_verified' => true]);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Test Student',
        'grade_level' => 'Grade 4',
    ]);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(3)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 300,
        'status' => 'pending',
    ]);
    Payment::create(['session_id' => $session->id, 'amount' => 300, 'status' => 'pending']);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Dashboard')
            ->has('stats')
            ->has('pendingRequests', 1)
            ->has('todaySessions', 0));
});

test('only admins can open the admin dashboard', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($parent)->get(route('admin.dashboard'))->assertForbidden();
});
test('with nothing today, the dashboard lists the next sessions coming up', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => 'Grade 6']);

    foreach ([1, 2, 3, 4] as $days) {
        TutoringSession::create([
            'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
            'location_type' => 'onsite', 'session_date' => now()->addDays($days)->toDateString(), 'start_time' => '09:00',
            'end_time' => '10:00', 'rate_applied' => 300, 'status' => 'pending',
        ]);
    }

    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->has('todaySessions', 0)
            ->has('upcoming', 3)
            ->where('upcoming.0.session_date', fn ($date) => str_starts_with((string) $date, now()->addDay()->toDateString())));
});

test('the pending payment total leaves out cancelled bookings', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Leo', 'grade_level' => 'Grade 6']);

    foreach (['pending' => 300, 'cancelled' => 500] as $status => $amount) {
        $session = TutoringSession::create([
            'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math', 'session_type' => '1on1',
            'location_type' => 'onsite', 'session_date' => now()->addDays(2)->toDateString(), 'start_time' => $status === 'pending' ? '09:00' : '11:00',
            'end_time' => $status === 'pending' ? '10:00' : '12:00', 'rate_applied' => $amount, 'status' => $status,
        ]);
        Payment::create(['session_id' => $session->id, 'amount' => $amount, 'status' => 'pending']);
    }

    $this->actingAs($admin)->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page->where('stats.pendingAmount', fn ($v) => (float) $v === 300.0));
});
