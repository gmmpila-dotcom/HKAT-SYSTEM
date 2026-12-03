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
use Inertia\Inertia;
use Inertia\Response;

/**
 * Parent ↔ tutor chat, one conversation per session. The pages poll for new
 * messages every few seconds; "Seen" comes from messages.read_at, and each
 * side can archive a conversation from their own list.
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

        if ($user->role !== 'parent') {
            abort(403);
        }

        $validated = $request->validate([
            'session_id' => ['required', 'exists:tutoring_sessions,id'],
        ]);

        $session = TutoringSession::whereKey($validated['session_id'])
            ->whereHas('studentProfile', function ($query) use ($user) {
                $query->where('parent_id', $user->id);
            })
            ->firstOrFail();

        $conversation = Conversation::firstOrCreate([
            'session_id' => $session->id,
        ], [
            'parent_id' => $user->id,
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
                    'body' => $m->body,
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

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => $validated['body'],
        ]);

        // A new message brings an archived chat back for both sides, and moves it to the top.
        $conversation->forceFill(['parent_archived_at' => null, 'tutor_archived_at' => null, 'updated_at' => now()])->save();

        $recipient = $request->user()->id === $conversation->parent_id
            ? $conversation->tutor
            : $conversation->parent;

        $recipient?->notify(new SessionStatusNotification(
            'New message',
            'You have a new message about a tutoring session.',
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
                        'body' => $last->body,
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
