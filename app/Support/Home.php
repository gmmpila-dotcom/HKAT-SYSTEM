<?php

namespace App\Support;

use App\Models\User;

/** Where each kind of user lands after signing up or logging in. */
class Home
{
    public static function for(?User $user): string
    {
        return match ($user?->role) {
            'admin' => route('admin.dashboard', absolute: false),
            'tutor' => route('tutor.dashboard', absolute: false),
            default => route('parent.dashboard', absolute: false),
        };
    }

    public static function welcome(User $user, bool $new = false): string
    {
        $first = strtok(trim((string) $user->name), ' ') ?: 'there';

        return $new
            ? 'Welcome to HKAT, '.$first.'! Your account is ready.'
            : 'You’re logged in. Welcome back, '.$first.'!';
    }
}
