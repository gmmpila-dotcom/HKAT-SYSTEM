<?php

namespace App\Http\Controllers;

use App\Models\SessionPhoto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Serves a session photo. Photos are private files, so only the session's
 * tutor, the child's parent and the admin can open them.
 */
class SessionPhotoController extends Controller
{
    public function show(Request $request, SessionPhoto $photo): StreamedResponse
    {
        $user = $request->user();
        $photo->load('session.studentProfile:id,parent_id');

        $allowed = $user->role === 'admin'
            || ($user->role === 'tutor' && (int) $photo->tutor_id === (int) $user->id)
            || ($user->role === 'parent' && (int) $photo->session?->studentProfile?->parent_id === (int) $user->id);

        if (! $allowed) {
            abort(403);
        }

        $disk = Storage::disk('local');

        if (! $disk->exists($photo->path)) {
            abort(404);
        }

        $name = 'hkat-session-'.$photo->session_id.'-'.$photo->id.'.'.pathinfo($photo->path, PATHINFO_EXTENSION);

        return $request->boolean('download')
            ? $disk->download($photo->path, $name)
            : $disk->response($photo->path, $name, ['Cache-Control' => 'private, max-age=3600']);
    }
}
