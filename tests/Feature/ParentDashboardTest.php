<?php

use App\Models\Payment;
use App\Models\ProgressNote;
use App\Models\SessionPhoto;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function createDashboardSession(User $parent, User $tutor, string $studentName): TutoringSession
{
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

test('parent dashboard only shows sessions belonging to the authenticated parent', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $otherParent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $ownSession = createDashboardSession($parent, $tutor, 'Own Student');
    createDashboardSession($otherParent, $tutor, 'Other Student');

    $response = $this->actingAs($parent)->get(route('parent.dashboard'));

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Parent/Dashboard')
        ->has('sessions', 1)
        ->where('sessions.0.id', $ownSession->id));
});

test('non-parent users cannot access the parent dashboard', function () {
    $tutor = User::factory()->create(['role' => 'tutor']);

    $response = $this->actingAs($tutor)->get(route('parent.dashboard'));

    $response->assertForbidden();
});

test('the parent dashboard sidebar gets the newest tutor note with its session photos', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor', 'name' => 'Glenn Pila']);
    $session = createDashboardSession($parent, $tutor, 'Wilbert');

    ProgressNote::create([
        'student_profile_id' => $session->student_profile_id,
        'tutor_id' => $tutor->id,
        'note' => 'Older note',
    ]);
    $this->travel(1)->minutes();
    ProgressNote::create([
        'student_profile_id' => $session->student_profile_id,
        'tutor_id' => $tutor->id,
        'session_id' => $session->id,
        'note' => 'Wilbert wrote a full paragraph.',
    ]);
    foreach (range(1, 4) as $i) {
        SessionPhoto::create(['session_id' => $session->id, 'tutor_id' => $tutor->id, 'path' => 'session-photos/'.$i.'.jpg']);
    }

    $this->actingAs($parent)->get(route('parent.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('latestNote.note', 'Wilbert wrote a full paragraph.')
            ->where('latestNote.subject', 'Math')
            ->where('latestNote.photoCount', 4)
            ->has('latestNote.photos', 3));

    // Another parent's dashboard doesn't see it.
    $this->actingAs(User::factory()->create(['role' => 'parent']))->get(route('parent.dashboard'))
        ->assertInertia(fn (Assert $page) => $page->where('latestNote', null));
});

test('the parent dashboard sends each payment amount, tip included, for the balance', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $session = createDashboardSession($parent, $tutor, 'Tipper');
    $payment = Payment::create(['session_id' => $session->id, 'amount' => 450, 'status' => 'pending']);

    $this->actingAs($parent)->get(route('parent.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sessions.0.payment.id', $payment->id)
            ->where('sessions.0.payment.amount', fn ($amount) => (float) $amount === 450.0));
});
