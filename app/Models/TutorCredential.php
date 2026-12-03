<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A certification, job, school or award on a tutor's profile. */
class TutorCredential extends Model
{
    public const TYPES = ['certification', 'experience', 'education', 'award'];

    protected $fillable = [
        'tutor_profile_id',
        'type',
        'title',
        'organization',
        'period',
        'details',
        'sort_order',
    ];

    public function tutorProfile(): BelongsTo
    {
        return $this->belongsTo(TutorProfile::class);
    }

    /** The shape both profile pages use. */
    public function toCard(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'title' => $this->title,
            'organization' => $this->organization,
            'period' => $this->period,
            'details' => $this->details,
        ];
    }
}
