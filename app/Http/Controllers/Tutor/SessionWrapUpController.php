<?php

namespace App\Http\Controllers\Tutor;

use App\Http\Controllers\Controller;
use App\Models\ProgressNote;
use App\Models\SessionPhoto;
use App\Models\TutoringSession;
use App\Notifications\SessionStatusNotification;
use App\Support\SafeWrite;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * After a session, the tutor adds a progress note and photos for it.
 * The parent sees them on Progress and in the session gallery.
 */
class SessionWrapUpController extends Controller
{
    public const MAX_PHOTOS = 6;

    public function store(Request $request, TutoringSession $session): RedirectResponse
    {
        $this->ownCompleted($request, $session);

        // A photo PHP couldn't receive (too big for php.ini, no temp folder, ...):
        // say exactly why, instead of "failed to upload", and log it.
        foreach ($request->file('photos', []) as $index => $file) {
            if (! $file->isValid()) {
                \Illuminate\Support\Facades\Log::warning('Session photo upload failed', ['session' => $session->id, 'error' => $file->getError(), 'message' => $file->getErrorMessage()]);
                throw ValidationException::withMessages([
                    'photos.'.$index => 'This photo couldn’t be uploaded: '.$file->getErrorMessage(),
                ]);
            }
        }

        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:2000'],
            'photos' => ['nullable', 'array', 'max:'.self::MAX_PHOTOS],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'captions' => ['nullable', 'array'],
            'captions.*' => ['nullable', 'string', 'max:120'],
        ], [
            'photos.max' => 'You can add up to '.self::MAX_PHOTOS.' photos per session.',
            'photos.*.image' => 'Each photo must be a JPG, PNG or WebP image.',
            'photos.*.mimes' => 'Each photo must be a JPG, PNG or WebP image.',
            'photos.*.max' => 'Each photo must be 5 MB or smaller.',
        ]);

        $files = $request->file('photos', []);
        $note = trim((string) ($validated['note'] ?? ''));

        if (count($files) + $session->photos()->count() > self::MAX_PHOTOS) {
            throw ValidationException::withMessages([
                'photos' => 'This session can have up to '.self::MAX_PHOTOS.' photos. Remove one first.',
            ]);
        }

        if ($note === '' && count($files) === 0 && ! $session->progressNote()->exists()) {
            throw ValidationException::withMessages(['note' => 'Write a note or add at least one photo.']);
        }

        // Save the files first; if the database write fails, they are removed again.
        $stored = [];
        foreach ($files as $index => $file) {
            $stored[] = [
                'path' => $file->store('session-photos/'.$session->id, 'local'),
                'caption' => $validated['captions'][$index] ?? null,
            ];
        }

        try {
            SafeWrite::run(function () use ($session, $note, $stored) {
                if ($note !== '') {
                    ProgressNote::updateOrCreate(
                        ['session_id' => $session->id],
                        [
                            'student_profile_id' => $session->student_profile_id,
                            'tutor_id' => $session->tutor_id,
                            'note' => $note,
                        ],
                    );
                } else {
                    $session->progressNote()->delete();
                }

                foreach ($stored as $photo) {
                    SessionPhoto::create([
                        'session_id' => $session->id,
                        'tutor_id' => $session->tutor_id,
                        'path' => $photo['path'],
                        'caption' => $photo['caption'] !== null ? trim($photo['caption']) : null,
                    ]);
                }
            }, 'The note and photos couldn’t be saved. Please try again.');
        } catch (\Throwable $error) {
            Storage::disk('local')->delete(array_column($stored, 'path'));
            throw $error;
        }

        $parent = $session->studentProfile?->parent;
        $parent?->notify(new SessionStatusNotification(
            'New progress update',
            'Your child\'s tutor added a note'.(count($stored) > 0 ? ' and photos' : '').' for '.$session->subject.'.',
            route('parent.progress.index', ['student' => $session->student_profile_id, 'focus' => 'subject-'.$session->subject]),
        ));

        return back()->with('status', 'wrap-up-saved');
    }

    public function destroyPhoto(Request $request, SessionPhoto $photo): RedirectResponse
    {
        $user = $request->user();

        if ($user->role !== 'tutor' || (int) $photo->tutor_id !== (int) $user->id) {
            abort(403);
        }

        $path = $photo->path;

        SafeWrite::run(fn () => $photo->delete(), 'The photo couldn’t be removed. Please try again.');
        Storage::disk('local')->delete($path);

        return back()->with('status', 'photo-removed');
    }

    private function ownCompleted(Request $request, TutoringSession $session): void
    {
        $user = $request->user();

        if ($user->role !== 'tutor' || (int) $session->tutor_id !== (int) $user->id) {
            abort(403);
        }

        if ($session->status !== 'completed') {
            throw ValidationException::withMessages([
                'note' => 'You can add a note and photos after the session is completed.',
            ]);
        }
    }
}
