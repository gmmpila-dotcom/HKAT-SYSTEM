<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function bookAgainParentWithSession(): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Adrique Aldana']);

    TutorProfile::create([
        'user_id' => $tutor->id,
        'specializations' => ['Math'],
        'is_verified' => true,
    ]);

    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Mika',
        'grade_level' => 'Grade 4',
    ]);

    $session = TutoringSession::create([
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(3)->toDateString(),
        'start_time' => '15:00',
        'end_time' => '17:00',
        'rate_applied' => 600,
        'status' => 'pending',
    ]);

    Payment::create(['session_id' => $session->id, 'amount' => 600, 'status' => 'pending']);

    return [$parent, $tutor, $student, $session];
}

test('after booking, billing gets the new session so it can offer Book again', function () {
    [$parent, $tutor, $student] = bookAgainParentWithSession();

    $response = $this->actingAs($parent)->post(route('parent.booking.store'), [
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDays(5)->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
    ]);

    $booked = TutoringSession::latest('id')->firstOrFail();

    $response->assertSessionHasNoErrors()
        ->assertRedirect(route('parent.billing.index', absolute: false))
        ->assertSessionHas('bookedSession', $booked->id);

    $this->actingAs($parent)
        ->withSession(['status' => 'session-booked', 'bookedSession' => $booked->id])
        ->get(route('parent.billing.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/Billing/Index')
            ->where('flashStatus', 'session-booked')
            ->where('bookedSession', $booked->id));
});

test('book again fills the form with everything except the date', function () {
    [$parent, $tutor, $student, $session] = bookAgainParentWithSession();

    $this->actingAs($parent)
        ->get(route('parent.booking.create', ['again' => $session->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/Book')
            ->where('prefill.student_profile_id', $student->id)
            ->where('prefill.tutor_id', $tutor->id)
            ->where('prefill.subject', 'Math')
            ->where('prefill.session_type', '1on1')
            ->where('prefill.location_type', 'onsite')
            ->where('prefill.start_time', '15:00')
            ->where('prefill.hours', fn ($hours) => (float) $hours === 2.0)
            ->missing('prefill.session_date'));
});

test('a parent cannot copy another parent\'s booking', function () {
    [, , , $session] = bookAgainParentWithSession();
    $otherParent = User::factory()->create(['role' => 'parent']);

    $this->actingAs($otherParent)
        ->get(route('parent.booking.create', ['again' => $session->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/Book')
            ->where('prefill', null));
});

test('the booking page without book again has no prefill', function () {
    [$parent] = bookAgainParentWithSession();

    $this->actingAs($parent)
        ->get(route('parent.booking.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('prefill', null));
});

test('book again only copies details, it does not create a booking', function () {
    [$parent, , , $session] = bookAgainParentWithSession();

    $this->actingAs($parent)->get(route('parent.booking.create', ['again' => $session->id]))->assertOk();

    expect(TutoringSession::count())->toBe(1);
    expect(Payment::count())->toBe(1);
});
