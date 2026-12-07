<?php

use App\Models\Payment;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\TutorProfile;
use App\Models\User;
use App\Notifications\SessionStatusNotification;

test('a booking notifies the parent and tutor', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Notification Student',
        'grade_level' => 'Grade 4',
    ]);

    TutorProfile::create([
        'specializations' => ['Math', 'Reading', 'English', 'Science', 'Special Teaching'],
        'user_id' => $tutor->id,
        'is_verified' => true,
    ]);

    $response = $this->actingAs($parent)->post(route('parent.booking.store'), [
        'student_profile_id' => $student->id,
        'tutor_id' => $tutor->id,
        'subject' => 'Math',
        'session_type' => '1on1',
        'location_type' => 'onsite',
        'session_date' => now()->addDay()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '10:00',
    ]);

    $response->assertRedirect();
    expect($parent->notifications()->count())->toBe(1);
    expect($tutor->notifications()->count())->toBe(1);

    // Each notification links to the exact session, not just the dashboard.
    $session = TutoringSession::firstOrFail();
    expect($parent->notifications()->first()->data['url'])->toEndWith('/parent/dashboard?focus=session-'.$session->id);
    expect($tutor->notifications()->first()->data['url'])->toEndWith('/tutor/dashboard?focus=session-'.$session->id);
});

test('admin payment updates notify the parent and tutor', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Payment Student',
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
        'rate_applied' => 350,
        'status' => 'pending',
    ]);
    $payment = Payment::create([
        'session_id' => $session->id,
        'amount' => 350,
        'status' => 'pending',
    ]);

    $response = $this->actingAs($admin)->patch(route('admin.payments.mark-paid', $payment));

    $response->assertRedirect();
    expect($parent->notifications()->count())->toBe(1);
    expect($tutor->notifications()->count())->toBe(1);
});

test('users can only mark their own notifications as read', function () {
    $owner = User::factory()->create(['role' => 'parent']);
    $otherUser = User::factory()->create(['role' => 'parent']);
    $owner->notify(new SessionStatusNotification('Test', 'Test notification', route('parent.dashboard')));
    $notification = $owner->notifications()->firstOrFail();

    $response = $this->actingAs($otherUser)->patch(route('notifications.read', $notification));

    $response->assertForbidden();
    expect($notification->refresh()->read_at)->toBeNull();
});

test('opening a notification marks it read and goes to the item it is about', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $parent->notify(new SessionStatusNotification('Session confirmed', 'Confirmed.', 'http://localhost:8000/parent/dashboard?focus=session-7'));
    $notification = $parent->notifications()->firstOrFail();

    // Only the path is kept, so it opens on this site even if the link was saved with another host.
    $this->actingAs($parent)->get(route('notifications.open', $notification))
        ->assertRedirect('/parent/dashboard?focus=session-7');

    expect($notification->fresh()->read_at)->not->toBeNull();
});

test('a notification cannot be opened by someone else or send people off the site', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    $parent->notify(new SessionStatusNotification('Odd link', 'Test.', '//evil.example.com/steal'));
    $notification = $parent->notifications()->firstOrFail();

    $this->actingAs(User::factory()->create(['role' => 'parent']))
        ->get(route('notifications.open', $notification))
        ->assertForbidden();
    expect($notification->fresh()->read_at)->toBeNull();

    // An outside address is cut down to its path, so it stays on this site.
    $this->actingAs($parent)->get(route('notifications.open', $notification))
        ->assertRedirect('/steal');
});

test('the notifications page shows 20 at a time with the unread count', function () {
    $parent = User::factory()->create(['role' => 'parent']);
    foreach (range(1, 25) as $i) {
        $parent->notify(new SessionStatusNotification('Note '.$i, 'Message '.$i, route('parent.dashboard')));
    }
    $parent->notifications()->limit(3)->get()->each->markAsRead();

    $this->actingAs($parent)->get(route('notifications.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Notifications/Index')
            ->has('notifications', 20)
            ->where('pagination.lastPage', 2)
            ->where('pagination.total', 25)
            ->where('unreadCount', 22));

    $this->actingAs($parent)->get(route('notifications.index', ['page' => 2]))
        ->assertInertia(fn ($page) => $page->has('notifications', 5)->where('pagination.next', null));
});
