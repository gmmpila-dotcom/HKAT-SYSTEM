<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Runs a group of writes in one database transaction.
 * If any write fails, everything in the group is undone and the user
 * goes back to the same page with a clear message (shown in the page's
 * error banner) instead of an error screen.
 */
class SafeWrite
{
    /**
     * @template T
     *
     * @param  callable(): T  $work
     * @return T
     */
    public static function run(callable $work, string $failMessage)
    {
        try {
            return DB::transaction($work);
        } catch (Throwable $e) {
            if (! DatabaseErrors::isDatabaseError($e)) {
                throw $e;
            }

            report($e);

            throw ValidationException::withMessages([
                'database' => DatabaseErrors::friendlyWriteMessage($e, $failMessage),
            ]);
        }
    }
}
