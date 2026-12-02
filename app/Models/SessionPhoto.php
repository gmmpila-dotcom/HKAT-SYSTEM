<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A photo a tutor took during a session, shown to that child's parent. */
class SessionPhoto extends Model
{
    protected $fillable = [
        'session_id',
        'tutor_id',
        'path',
        'caption',
    ];

    protected $hidden = ['path'];

    protected $appends = ['url'];

    public function session(): BelongsTo
    {
        return $this->belongsTo(TutoringSession::class, 'session_id');
    }

    public function tutor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tutor_id');
    }

    /** The photo is served through a route that checks who is asking. */
    public function getUrlAttribute(): string
    {
        return route('session-photos.show', $this->id);
    }
}
