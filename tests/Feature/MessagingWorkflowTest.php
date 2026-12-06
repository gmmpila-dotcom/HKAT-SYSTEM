<?php

use App\Models\Conversation;
use App\Models\Message;
use App\Models\StudentProfile;
use App\Models\TutoringSession;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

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

test('a participant can send a photo, and only the two people in the chat can open it', function () {
    Storage::fake('local');
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create(['parent_id' => $parent->id, 'tutor_id' => $tutor->id, 'session_id' => $session->id]);

    $this->actingAs($tutor)->post(route('messages.send', $conversation), [
        'photo' => UploadedFile::fake()->create('worksheet.jpg', 200, 'image/jpeg'),
    ])->assertRedirect()->assertSessionHasNoErrors();

    $message = Message::firstOrFail();
    expect($message->body)->toBe('');
    Storage::disk('local')->assertExists($message->photo_path);

    $this->actingAs($parent)->get(route('messages.photo', [$conversation, $message]))->assertOk();
    $this->actingAs(User::factory()->create(['role' => 'parent']))
        ->get(route('messages.photo', [$conversation, $message]))->assertForbidden();
});

test('a message needs text or a photo, and only photos are accepted', function () {
    Storage::fake('local');
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create(['parent_id' => $parent->id, 'tutor_id' => $tutor->id, 'session_id' => $session->id]);

    $this->actingAs($parent)->post(route('messages.send', $conversation), ['body' => ''])
        ->assertSessionHasErrors('body');
    $this->actingAs($parent)->post(route('messages.send', $conversation), [
        'photo' => UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf'),
    ])->assertSessionHasErrors('photo');

    expect(Message::count())->toBe(0);
});

test('the sender can unsend their message, which removes its text and photo for both people', function () {
    Storage::fake('local');
    [$parent, $tutor, $session] = createMessagingSession();
    $conversation = Conversation::create(['parent_id' => $parent->id, 'tutor_id' => $tutor->id, 'session_id' => $session->id]);

    $this->actingAs($parent)->post(route('messages.send', $conversation), [
        'body' => 'Oops, wrong chat',
        'photo' => UploadedFile::fake()->create('wrong.jpg', 200, 'image/jpeg'),
    ]);
    $message = Message::firstOrFail();
    $path = $message->photo_path;

    $this->actingAs($tutor)->patch(route('messages.unsend', [$conversation, $message]))->assertForbidden();

    $this->actingAs($parent)->patch(route('messages.unsend', [$conversation, $message]))->assertRedirect();

    $message->refresh();
    expect($message->unsent_at)->not->toBeNull();
    expect($message->body)->toBe('');
    expect($message->photo_path)->toBeNull();
    Storage::disk('local')->assertMissing($path);
    expect(Message::count())->toBe(1);

    $this->actingAs($tutor)->get(route('messages.show', $conversation))
        ->assertInertia(fn ($page) => $page
            ->where('conversation.messages.0.unsent', true)
            ->where('conversation.messages.0.body', '')
            ->where('conversation.messages.0.photo', null));
});

test('a tutor can start a conversation about a session they teach', function () {
    [$parent, $tutor, $session] = createMessagingSession();

    $response = $this->actingAs($tutor)->post(route('messages.store'), ['session_id' => $session->id]);

    $conversation = Conversation::firstOrFail();
    $response->assertRedirect(route('messages.show', $conversation));
    expect($conversation->parent_id)->toBe($parent->id)
        ->and($conversation->tutor_id)->toBe($tutor->id);

    // Starting it again opens the same chat, from either side.
    $this->actingAs($parent)->post(route('messages.store'), ['session_id' => $session->id])
        ->assertRedirect(route('messages.show', $conversation));
    expect(Conversation::count())->toBe(1);
});

test('a tutor cannot start a conversation about another tutor\'s session, and admins cannot start one', function () {
    [, , $session] = createMessagingSession();

    $this->actingAs(User::factory()->create(['role' => 'tutor']))
        ->post(route('messages.store'), ['session_id' => $session->id])
        ->assertNotFound();
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->post(route('messages.store'), ['session_id' => $session->id])
        ->assertForbidden();

    expect(Conversation::count())->toBe(0);
});
