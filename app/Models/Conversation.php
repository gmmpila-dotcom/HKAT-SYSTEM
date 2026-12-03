<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Conversation extends Model
{
    use HasFactory;

    protected $fillable = ['parent_id', 'tutor_id', 'session_id', 'parent_archived_at', 'tutor_archived_at'];

    protected $casts = [
        'parent_archived_at' => 'datetime',
        'tutor_archived_at' => 'datetime',
    ];

    /** The column that holds this user's own "archived" time. */
    public function archiveColumnFor(User $user): string
    {
        return (int) $user->id === (int) $this->parent_id ? 'parent_archived_at' : 'tutor_archived_at';
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'parent_id');
    }

    public function tutor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tutor_id');
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(TutoringSession::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    public function latestMessage(): HasOne
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }
}
