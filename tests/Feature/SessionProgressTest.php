<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Carbon\Carbon;

function progressSession(int $daysAhead = 0, int $minutesAhead = 5): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Kid', 'grade_level' => 'Grade 3']);
    $when = Carbon::now('Asia/Manila')->addDays($daysAhead)->addMinutes($minutesAhead);
    $session = TutoringSession::create([
        'student_profile_id' => $student->id, 'tutor_id' => $tutor->id, 'subject' => 'Math',
        'session_type' => '1on1', 'location_type' => 'onsite',
        'session_date' => $when->toDateString(), 'start_time' => $when->format('H:i'),
        'end_time' => $when->copy()->addHour()->format('H:i'), 'rate_applied' => 250, 'status' => 'pending',
    ]);
    Payment::create(['session_id' => $session->id, 'amount' => 250, 'status' => 'paid', 'paid_at' => now()]);
    $session->update(['status' => 'confirmed']);

    return [$parent, $tutor, $session];
}

test('the tutor can start a session near its start time and end it to complete it', function () {
    [$parent, $tutor, $session] = progressSession();

    $this->actingAs($tutor)->post(route('sessions.start', $session))->assertSessionHasNoErrors();
    expect($session->refresh()->started_at)->not->toBeNull();

    $this->actingAs($tutor)->post(route('sessions.finish', $session))->assertSessionHasNoErrors();
    $session->refresh();
    expect($session->status)->toBe('completed');
    expect($session->ended_at)->not->toBeNull();
});

test('a session cannot be started days before its date', function () {
    [$parent, $tutor, $session] = progressSession(3);

    $this->actingAs($tutor)->post(route('sessions.start', $session))->assertSessionHasErrors('session');
    expect($session->refresh()->started_at)->toBeNull();
});

test('a session cannot be ended before it is started', function () {
    [$parent, $tutor, $session] = progressSession();

    $this->actingAs($tutor)->post(route('sessions.finish', $session))->assertSessionHasErrors('session');
    expect($session->refresh()->status)->toBe('confirmed');
});

test('only the assigned tutor can start or end a session', function () {
    [$parent, $tutor, $session] = progressSession();
    $other = User::factory()->create(['role' => 'tutor']);

    $this->actingAs($parent)->post(route('sessions.start', $session))->assertForbidden();
    $this->actingAs($other)->post(route('sessions.start', $session))->assertForbidden();
    $this->actingAs($other)->post(route('sessions.finish', $session))->assertForbidden();
});