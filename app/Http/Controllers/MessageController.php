<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\TutoringSession;
use App\Models\User;
use App\Notifications\SessionStatusNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Parent ↔ tutor chat, one conversation per session. The pages poll for new
 * messages every few seconds; "Seen" comes from messages.read_at, and each
 * side can archive a conversation from their own list. A message can carry
 * one photo (stored privately), and the sender can unsend their own message.
 */
class MessageController extends Controller
{
    public function index(Request $request): Response
    {
        $archived = $request->boolean('archived');

        return Inertia::render('Messages/Index', [
            'conversations' => $this->listFor($request->user(), $archived),
            'archivedView' => $archived,
            'archivedCount' => $this->archivedCount($request->user()),
            'status' => session('status'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! in_array($user->role, ['parent', 'tutor'], true)) {
            abort(403);
        }

        $validated = $request->validate([
            'session_id' => ['required', 'exists:tutoring_sessions,id'],
        ]);

        // A parent starts a chat about their child's session; a tutor about a session they teach.
        $session = TutoringSession::with('studentProfile:id,parent_id')
            ->whereKey($validated['session_id'])
            ->when(
                $user->role === 'parent',
                fn ($query) => $query->whereHas('studentProfile', fn ($q) => $q->where('parent_id', $user->id)),
                fn ($query) => $query->where('tutor_id', $user->id),
            )
            ->firstOrFail();

        $parentId = $session->studentProfile?->parent_id;

        if (! $parentId || ! $session->tutor_id) {
            abort(404);
        }

        $conversation = Conversation::firstOrCreate([
            'session_id' => $session->id,
        ], [
            'parent_id' => $parentId,
            'tutor_id' => $session->tutor_id,
        ]);

        return redirect()->route('messages.show', $conversation);
    }

    public function show(Request $request, Conversation $conversation): Response
    {
        $this->authorizeParticipant($request, $conversation);
        $user = $request->user();

        // Opening (or polling) the chat marks the other person's messages as read.
        $conversation->messages()
            ->where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        $conversation->load([
            'parent:id,name',
            'tutor:id,name',
            'session:id,subject,session_date,start_time,student_profile_id',
            'session.studentProfile:id,student_name',
            'messages' => fn ($q) => $q->orderBy('id'),
        ]);

        $mineIsParent = (int) $user->id === (int) $conversation->parent_id;
        $other = $mineIsParent ? $conversation->tutor : $conversation->parent;

        return Inertia::render('Messages/Show', [
            'conversation' => [
                'id' => $conversation->id,
                'person' => $other?->name,
                'personRole' => $mineIsParent ? 'tutor' : 'parent',
                'archived' => $conversation->{$conversation->archiveColumnFor($user)} !== null,
                'session' => $conversation->session ? [
                    'subject' => $conversation->session->subject,
                    'date' => $conversation->session->session_date?->toDateString(),
                    'start' => substr((string) $conversation->session->start_time, 0, 5),
                    'student' => $conversation->session->studentProfile?->student_name,
                ] : null,
                'messages' => $conversation->messages->map(fn (Message $m) => [
                    'id' => $m->id,
                    'body' => $m->unsent_at ? '' : $m->body,
                    'photo' => $m->photo_path && ! $m->unsent_at ? route('messages.photo', [$conversation, $m]) : null,
                    'unsent' => $m->unsent_at !== null,
                    'mine' => (int) $m->sender_id === (int) $user->id,
                    'created_at' => $m->created_at?->toIso8601String(),
                    'read_at' => $m->read_at?->toIso8601String(),
                ])->values(),
            ],
            'conversations' => $this->listFor($user, false),
            'archivedCount' => $this->archivedCount($user),
        ]);
    }

    public function send(Request $request, Conversation $conversation): RedirectResponse
    {
        $this->authorizeParticipant($request, $conversation);

        $file = $request->file('photo');

        // Explain PHP upload problems (file too big for php.ini, etc.) instead of a vague error.
        if ($file && ! $file->isValid()) {
            Log::warning('Message photo upload failed', ['conversation' => $conversation->id, 'error' => $file->getError(), 'message' => $file->getErrorMessage()]);

            throw ValidationException::withMessages(['photo' => 'This photo couldn’t be uploaded: '.$file->getErrorMessage()]);
        }

        $validated = $request->validate([
            'body' => ['nullable', 'string', 'max:2000', 'required_without:photo'],
            'photo' => ['nullable', 'image', 'max:5120'],
        ], [
            'body.required_without' => 'Type a message or add a photo.',
            'photo.image' => 'Only photos can be sent (JPG, PNG, GIF or WebP).',
            'photo.max' => 'This photo is too big. The limit is 5 MB.',
        ]);

        $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => trim((string) ($validated['body'] ?? '')),
            'photo_path' => $file ? Storage::disk('local')->putFile('message-photos', $file) : null,
        ]);

        // A new message brings an archived chat back for both sides, and moves it to the top.
        $conversation->forceFill(['parent_archived_at' => null, 'tutor_archived_at' => null, 'updated_at' => now()])->save();

        $recipient = $request->user()->id === $conversation->parent_id
            ? $conversation->tutor
            : $conversation->parent;

        $recipient?->notify(new SessionStatusNotification(
            'New message',
            $file ? 'You received a photo about a tutoring session.' : 'You have a new message about a tutoring session.',
            route('messages.show', $conversation),
        ));

        return redirect()->back();
    }

    /** Archive or bring back a chat, for the current user only. */
    public function archive(Request $request, Conversation $conversation): RedirectResponse
    {
        $this->authorizeParticipant($request, $conversation);
        $archive = $request->boolean('archived', true);

        $conversation->forceFill([$conversation->archiveColumnFor($request->user()) => $archive ? now() : null])->save();

        return $archive
            ? redirect()->route('messages.index')->with('status', 'conversation-archived')
            : back()->with('status', 'conversation-unarchived');
    }

    /** Shows a chat photo. Only the two people in the chat can open it. */
    public function photo(Request $request, Conversation $conversation, Message $message): StreamedResponse
    {
        $this->authorizeParticipant($request, $conversation);

        if ((int) $message->conversation_id !== (int) $conversation->id || ! $message->photo_path || $message->unsent_at) {
            abort(404);
        }

        $disk = Storage::disk('local');

        if (! $disk->exists($message->photo_path)) {
            abort(404);
        }

        $name = 'hkat-chat-'.$conversation->id.'-'.$message->id.'.'.pathinfo($message->photo_path, PATHINFO_EXTENSION);

        return $request->boolean('download')
            ? $disk->download($message->photo_path, $name)
            : $disk->response($message->photo_path, $name, ['Cache-Control' => 'private, max-age=3600']);
    }

    /**
     * Unsend your own message. The row stays so the chat keeps its order, but
     * the text and photo are removed for both people.
     */
    public function unsend(Request $request, Conversation $conversation, Message $message): RedirectResponse
    {
        $this->authorizeParticipant($request, $conversation);

        if ((int) $message->conversation_id !== (int) $conversation->id) {
            abort(404);
        }

        if ((int) $message->sender_id !== (int) $request->user()->id) {
            abort(403);
        }

        if (! $message->unsent_at) {
            if ($message->photo_path) {
                Storage::disk('local')->delete($message->photo_path);
            }

            $message->forceFill(['body' => '', 'photo_path' => null, 'unsent_at' => now()])->save();
        }

        return back();
    }

    private function listFor(User $user, bool $archived): Collection
    {
        return Conversation::where(fn ($q) => $q->where('parent_id', $user->id)->orWhere('tutor_id', $user->id))
            ->where(function ($q) use ($user, $archived) {
                $q->where(function ($q) use ($user, $archived) {
                    $q->where('parent_id', $user->id)->{$archived ? 'whereNotNull' : 'whereNull'}('parent_archived_at');
                })->orWhere(function ($q) use ($user, $archived) {
                    $q->where('tutor_id', $user->id)->{$archived ? 'whereNotNull' : 'whereNull'}('tutor_archived_at');
                });
            })
            ->with(['parent:id,name', 'tutor:id,name', 'session:id,subject,session_date', 'latestMessage'])
            ->withCount(['messages as unread' => fn ($q) => $q->where('sender_id', '!=', $user->id)->whereNull('read_at')])
            ->get()
            ->map(function (Conversation $c) use ($user) {
                $mineIsParent = (int) $user->id === (int) $c->parent_id;
                $last = $c->latestMessage;

                return [
                    'id' => $c->id,
                    'person' => ($mineIsParent ? $c->tutor : $c->parent)?->name,
                    'personRole' => $mineIsParent ? 'tutor' : 'parent',
                    'subject' => $c->session?->subject,
                    'last' => $last ? [
                        'body' => $last->unsent_at ? '' : $last->body,
                        'photo' => $last->photo_path !== null && ! $last->unsent_at,
                        'unsent' => $last->unsent_at !== null,
                        'mine' => (int) $last->sender_id === (int) $user->id,
                        'created_at' => $last->created_at?->toIso8601String(),
                    ] : null,
                    'unread' => (int) $c->unread,
                    'activity' => ($last?->created_at ?? $c->updated_at)?->toIso8601String(),
                ];
            })
            ->sortByDesc('activity')
            ->values();
    }

    private function archivedCount(User $user): int
    {
        return Conversation::where(fn ($q) => $q->where('parent_id', $user->id)->whereNotNull('parent_archived_at'))
            ->orWhere(fn ($q) => $q->where('tutor_id', $user->id)->whereNotNull('tutor_archived_at'))
            ->count();
    }

    private function authorizeParticipant(Request $request, Conversation $conversation): void
    {
        if (! in_array($request->user()->id, [$conversation->parent_id, $conversation->tutor_id], true)) {
            abort(403);
        }
    }
}
