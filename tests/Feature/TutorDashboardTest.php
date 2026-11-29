<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function createTutorDashboardSession(User $tutor, string $studentName): TutoringSession
{
    $parent = User::factory()->create(['role' => 'parent']);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => $studentName,
        'grade_level' => 'Grade 4',
    ]);

    return TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDay()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 350,
        'status' => 'pending',
    ]);
}

test('tutor dashboard only shows sessions assigned to the authenticated tutor', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $otherTutor = User::factory()->create(['role' => 'tutor']);
    $ownSession = createTutorDashboardSession($tutor, 'Own Student');
    createTutorDashboardSession($otherTutor, 'Other Student');

    $response = $this->actingAs($tutor)->get(route('tutor.dashboard'));

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Tutor/Dashboard')
        ->has('upcoming', 1)
        ->where('upcoming.0.id', $ownSession->id));
});

test('tutor dashboard includes each session payment status', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $session = createTutorDashboardSession($tutor, 'Paid Student');
    Payment::create([
        'session_id' => $session->id,
        'amount' => 350,
        'status' => 'paid',
        'paid_at' => now(),
    ]);

    $response = $this->actingAs($tutor)->get(route('tutor.dashboard'));

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Tutor/Dashboard')
        ->has('upcoming', 1)
        ->where('upcoming.0.id', $session->id)
        ->where('upcoming.0.payment.status', 'paid'));

    $unpaidSession = createTutorDashboardSession($tutor, 'Unpaid Student');
    $response = $this->actingAs($tutor)->get(route('tutor.dashboard'));

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Tutor/Dashboard')
        ->has('upcoming', 2)
        ->where('upcoming.1.id', $unpaidSession->id)
        ->where('upcoming.1.payment', null));
});

test('tutor dashboard splits sessions into upcoming and past', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $today = now('Asia/Manila')->toDateString();

    $tomorrow = createTutorDashboardSession($tutor, 'Tomorrow Student');
    $laterToday = createTutorDashboardSession($tutor, 'Today Student');
    $laterToday->update(['session_date' => $today, 'status' => 'pending']);

    $overdue = createTutorDashboardSession($tutor, 'Overdue Student');
    $overdue->update(['session_date' => now()->subMonth()->toDateString(), 'status' => 'pending']);

    $finished = createTutorDashboardSession($tutor, 'Finished Student');
    $finished->update(['session_date' => $today, 'status' => 'cancelled']);

    $this->actingAs($tutor)->get(route('tutor.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('Tutor/Dashboard')
            ->has('upcoming', 2)
            ->where('upcoming.0.id', $laterToday->id)
            ->where('upcoming.1.id', $tomorrow->id)
            ->has('past', 2)
            ->where('past.0.id', $finished->id)
            ->where('past.1.id', $overdue->id));
});

test('a session that is in progress stays in upcoming even after its date', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);
    $session = createTutorDashboardSession($tutor, 'Live Student');
    \Illuminate\Support\Facades\DB::table('tutoring_sessions')->where('id', $session->id)->update([
        'session_date' => now()->subDay()->toDateString(),
        'status' => 'confirmed',
        'started_at' => now()->subHour(),
    ]);

    $this->actingAs($tutor)->get(route('tutor.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->has('upcoming', 1)
            ->where('upcoming.0.id', $session->id)
            ->has('past', 0));
});
