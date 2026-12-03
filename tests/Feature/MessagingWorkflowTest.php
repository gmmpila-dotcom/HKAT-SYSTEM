<?php

use App\Models\Conversation;
use App\Models\Message;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;

function createMessagingSession(): array
{
    $parent = User::factory()->create(['role' => 'parent']);
    $tutor = User::factory()->create(['role' => 'tutor']);
    $student = StudentProfile::create([
        'parent_id' => $parent->id,
        'student_name' => 'Messaging Student',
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

    return [$parent, $tutor, $session];
}

test('a parent can start one conversation for their tutoring session', function () {
    [$parent, $tutor, $session] = createMessagingSession();

    $response = $this->actingAs($parent)->post(route('messages.store'), [
        'session_id' => $session->id,
    ]);

    $conversation = Conversation::firstOrFail();
    $response->assertRedirect(route('messages.show', $conversation));
    expect($conversation->parent_id)->toBe($parent->id);
    expect($conversation->tutor_id)->toBe($tutor->id);
});

test('only conversation participants can read and send messages', function () {
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create([
        'parent_id' => $parent->id,
        'tutor_id' => $tutor->id,
        'session_id' => $session->id,
    ]);
    $outsider = User::factory()->create(['role' => 'parent']);

    $response = $this->actingAs($outsider)->get(route('messages.show', $conversation));
    $response->assertForbidden();

    $response = $this->actingAs($parent)->post(route('messages.send', $conversation), [
        'body' => 'Can we discuss the lesson time?',
    ]);

    $response->assertRedirect();
    expect(Message::firstOrFail()->sender_id)->toBe($parent->id);
});

test('the tutor can reply in a parent-created conversation', function () {
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create([
        'parent_id' => $parent->id,
        'tutor_id' => $tutor->id,
        'session_id' => $session->id,
    ]);

    $response = $this->actingAs($tutor)->post(route('messages.send', $conversation), [
        'body' => 'Yes, that time works for me.',
    ]);

    $response->assertRedirect();
    expect(Message::firstOrFail()->sender_id)->toBe($tutor->id);
});

function startConversation(): array
{
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create(['parent_id' => $parent->id, 'tutor_id' => $tutor->id, 'session_id' => $session->id]);

    return [$parent, $tutor, $conversation];
}

test('the chat list shows the last message and unread count', function () {
    [$parent, $tutor, $conversation] = startConversation();
    $this->actingAs($tutor)->post(route('messages.send', $conversation), ['body' => 'First']);
    $this->actingAs($tutor)->post(route('messages.send', $conversation), ['body' => 'Second']);

    $this->actingAs($parent)->get(route('messages.index'))
        ->assertInertia(fn ($page) => $page
            ->where('conversations.0.unread', 2)
            ->where('conversations.0.last.body', 'Second')
            ->where('conversations.0.last.mine', false));
});

test('opening a chat marks the other person\'s messages as seen', function () {
    [$parent, $tutor, $conversation] = startConversation();
    $this->actingAs($parent)->post(route('messages.send', $conversation), ['body' => 'Hello']);

    expect(Message::firstOrFail()->read_at)->toBeNull();

    $this->actingAs($tutor)->get(route('messages.show', $conversation))->assertOk();
    $this->actingAs($parent)->get(route('messages.show', $conversation))
        ->assertInertia(fn ($page) => $page
            ->where('conversation.messages.0.mine', true)
            ->where('conversation.messages.0.read_at', fn ($v) => $v !== null));
});

test('archiving hides a chat only from your own list, and a new message brings it back', function () {
    [$parent, $tutor, $conversation] = startConversation();

    $this->actingAs($parent)->patch(route('messages.archive', $conversation), ['archived' => true])->assertRedirect(route('messages.index'));

    $this->actingAs($parent)->get(route('messages.index'))
        ->assertInertia(fn ($page) => $page->has('conversations', 0)->where('archivedCount', 1));
    $this->actingAs($parent)->get(route('messages.index', ['archived' => 1]))
        ->assertInertia(fn ($page) => $page->has('conversations', 1));
    $this->actingAs($tutor)->get(route('messages.index'))
        ->assertInertia(fn ($page) => $page->has('conversations', 1));

    $this->actingAs($tutor)->post(route('messages.send', $conversation), ['body' => 'Are you there?']);

    $this->actingAs($parent)->get(route('messages.index'))
        ->assertInertia(fn ($page) => $page->has('conversations', 1)->where('archivedCount', 0));
    expect(Conversation::count())->toBe(1)->and(Message::count())->toBe(1);
});

test('only people in the chat can archive it', function () {
    [, , $conversation] = startConversation();

    $this->actingAs(User::factory()->create(['role' => 'parent']))
        ->patch(route('messages.archive', $conversation), ['archived' => true])
        ->assertForbidden();
});
