<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function cancelSetup(string $sessionStatus = 'pending', string $paymentStatus = 'pending'): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $tutor->id, 'specializations' => ['Math', 'Writing'], 'is_verified' => true]);

    $student = StudentProfile::create(['parent_id' => $parent->id, 'student_name' => 'Mika', 'grade_level' => 'Grade 4']);

    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(2)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
        'rate_applied' => 300,
        'status' => 'pending',
    ]);

    $payment = Payment::create([
        'session_id' => $session->id,
        'amount' => 300,
        'status' => $paymentStatus,
        'paid_at' => $paymentStatus === 'paid' ? now() : null,
    ]);

    // A session can only be confirmed once its payment exists and is paid.
    if ($sessionStatus !== 'pending') {
        $session->update(['status' => $sessionStatus]);
    }

    return [$parent, $tutor, $student, $session, $payment];
}

test('a parent can cancel their own unpaid pending booking', function () {
    [$parent, $tutor, , $session] = cancelSetup();

    $this->actingAs($parent)
        ->patch(route('parent.sessions.cancel', $session))
        ->assertSessionHasNoErrors()
        ->assertSessionHas('status', 'booking-cancelled');

    expect($session->fresh()->status)->toBe('cancelled');
    expect($tutor->notifications()->count())->toBe(1);
});

test('a parent cannot cancel a paid booking', function () {
    [$parent, , , $session] = cancelSetup('pending', 'paid');

    $this->actingAs($parent)
        ->patch(route('parent.sessions.cancel', $session))
        ->assertSessionHasErrors('session');

    expect($session->fresh()->status)->toBe('pending');
});

test('a parent cannot cancel a confirmed booking', function () {
    [$parent, , , $session] = cancelSetup('confirmed', 'paid');

    $this->actingAs($parent)
        ->patch(route('parent.sessions.cancel', $session))
        ->assertSessionHasErrors('session');

    expect($session->fresh()->status)->toBe('confirmed');
});

test('a parent cannot cancel another parent\'s booking', function () {
    [, , , $session] = cancelSetup();
    $other = User::factory()->create(['role' => 'parent']);

    $this->actingAs($other)
        ->patch(route('parent.sessions.cancel', $session))
        ->assertForbidden();

    expect($session->fresh()->status)->toBe('pending');
});

test('a cancelled unpaid booking leaves billing and its total', function () {
    [$parent, , , $session] = cancelSetup();

    $this->actingAs($parent)->patch(route('parent.sessions.cancel', $session));

    $this->actingAs($parent)
        ->get(route('parent.billing.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('payments', 0)
            ->where('totalDue', fn ($due) => (float) $due === 0.0));
});

test('a cancelled booking cannot be paid', function () {
    [$parent, , , $session, $payment] = cancelSetup();

    $this->actingAs($parent)->patch(route('parent.sessions.cancel', $session));

    $this->actingAs($parent)
        ->post(route('parent.payments.demo', $payment))
        ->assertSessionHasErrors('payment');

    expect($payment->fresh()->status)->toBe('pending');
});

test('the same child cannot be booked twice at the same time', function () {
    [$parent, , $student] = cancelSetup();
    $otherTutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $otherTutor->id, 'specializations' => ['Writing'], 'is_verified' => true]);

    $this->actingAs($parent)->post(route('parent.booking.store'), [
        'student_profile_id' => $student->id,
        'tutor_id' => $otherTutor->id,
        'subject' => 'Writing',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(2)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
    ])->assertSessionHasErrors('start_time');

    expect(TutoringSession::count())->toBe(1);
});

test('a child can be booked again at a time freed by a cancelled booking', function () {
    [$parent, , $student, $session] = cancelSetup();
    $session->update(['status' => 'cancelled']);
    $otherTutor = User::factory()->create(['role' => 'tutor']);
    TutorProfile::create(['user_id' => $otherTutor->id, 'specializations' => ['Writing'], 'is_verified' => true]);

    $this->actingAs($parent)->post(route('parent.booking.store'), [
        'student_profile_id' => $student->id,
        'tutor_id' => $otherTutor->id,
        'subject' => 'Writing',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(2)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
    ])->assertSessionHasNoErrors();

    expect(TutoringSession::count())->toBe(2);
});
