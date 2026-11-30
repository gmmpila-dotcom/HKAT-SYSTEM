<?php

namespace App\Support;

use App\Models\User;

class PayrollCalculator
{
    public const TUTOR_SHARE = 0.40;

    /** The studio owner is marked in the database (users.is_owner). */
    public static function isOwner(?User $tutor): bool
    {
        return (bool) $tutor?->is_owner;
    }

    /** Tutor's share of the session price (owner keeps 100%). */
    public static function tutorShare(float $price, ?User $tutor): float
    {
        return round(self::isOwner($tutor) ? $price : $price * self::TUTOR_SHARE, 2);
    }

    public static function adminShare(float $price, ?User $tutor): float
    {
        return round($price - self::tutorShare($price, $tutor), 2);
    }
}