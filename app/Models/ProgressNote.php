<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgressNote extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_profile_id',
        'tutor_id',
        'session_id',
        'note',
    ];

    public function studentProfile(): BelongsTo
    {
        return $this->belongsTo(StudentProfile::class);
    }

    /** The session this note is about. Empty for older notes written from My Students. */
    public function session(): BelongsTo
    {
        return $this->belongsTo(TutoringSession::class, 'session_id');
    }

    public function tutor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tutor_id');
    }
}
