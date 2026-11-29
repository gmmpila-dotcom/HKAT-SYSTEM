<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function createReportSession(User $parent, User $tutor, string $status, string $paymentStatus, float $amount): TutoringSession
{
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => fake()->name(),
        'grade_level' => 'Grade 4',
    ]);

    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDay()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => $amount,
        'status' => 'pending',
    ]);

    Payment::create([
        'session_id' => $session->id,
        'amount' => $amount,
        'status' => $paymentStatus,
        'paid_at' => $paymentStatus === 'paid' ? now() : null,
    ]);

    if ($status !== 'pending') {
        $session->update(['status' => $status]);
    }

    return $session;
}

test('admin reports aggregate session and payment data', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    createReportSession($parent, $tutor, 'pending', 'pending', 350);
    createReportSession($parent, $tutor, 'confirmed', 'paid', 500);

    $response = $this->actingAs($admin)->get(route('admin.reports.index'));

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Admin/Reports/Index')
        ->where('totalSessions', 2)
        ->where('confirmedSessions', 1)
        ->where('pendingRevenue', fn ($value) => (float) $value === 350.0)
        ->where('paidRevenue', fn ($value) => (float) $value === 500.0));
});

test('non-admin users cannot access admin reports', function () {
    $parent = User::factory()->create(['role' => 'parent']);

    $response = $this->actingAs($parent)->get(route('admin.reports.index'));

    $response->assertForbidden();
});

function reportSessionOn(User $tutor, string $subject, string $location, string $status, string $paymentStatus, float $amount): TutoringSession
{
    $session = createReportSession(User::factory()->create(['role' => 'parent']), $tutor, $status, $paymentStatus, $amount);
    $session->update(['session_date' => now('Asia/Manila')->toDateString(), 'subject' => $subject, 'location_type' => $location]);

    return $session;
}

test('admin reports build the five analytics for the selected range', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $ana = User::factory()->create(['role' => 'tutor', 'name' => 'Ana Tutor']);
    $ben = User::factory()->create(['role' => 'tutor', 'name' => 'Ben Tutor']);

    reportSessionOn($ana, 'Math', 'onsite', 'completed', 'paid', 500);
    reportSessionOn($ben, 'Science', 'online', 'completed', 'paid', 400);
    $owing = reportSessionOn($ana, 'Math', 'onsite', 'pending', 'pending', 350);
    reportSessionOn($ana, 'English', 'home', 'cancelled', 'pending', 300);

    $this->actingAs($admin)
        ->get(route('admin.reports.index', ['range' => 3]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Reports/Index')
            ->where('range', 3)
            ->has('revenue.labels', 3)
            ->where('revenue.series.0.key', 'onsite')
            ->where('revenue.series.0.values.2', fn ($v) => (float) $v === 500.0)
            ->where('revenue.series.2.key', 'online')
            ->where('revenue.series.2.values.2', fn ($v) => (float) $v === 400.0)
            ->where('collection.billed', fn ($v) => (float) $v === 1250.0)
            ->where('collection.paid', fn ($v) => (float) $v === 900.0)
            ->has('collection.owing', 1)
            ->where('collection.owing.0.student_id', $owing->student_profile_id)
            ->where('collection.owing.0.amount', fn ($v) => (float) $v === 350.0)
            ->where('status.booked', 4)
            ->where('status.confirmed', 2)
            ->where('status.completed', 2)
            ->where('status.cancelled', 1)
            ->where('status.pending', 1)
            ->has('tutors', 2)
            ->where('tutors.0.name', 'Ana Tutor')
            ->where('tutors.0.sessions', 1)
            ->where('tutors.0.hours', fn ($v) => (float) $v === 1.0)
            ->where('tutors.0.upcoming', 1)
            ->where('tutors.0.owed', fn ($v) => (float) $v === 200.0)
            ->has('subjects', 2));
});

test('admin reports fall back to six months for an unknown range', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('admin.reports.index', ['range' => 99]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('range', 6)
            ->has('revenue.labels', 6)
            ->where('status.booked', 0)
            ->has('collection.owing', 0));
});
