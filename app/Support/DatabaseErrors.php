<?php

namespace App\Support;

use Illuminate\Database\QueryException;
use Illuminate\Database\SQLiteDatabaseDoesNotExistException;
use PDOException;
use Throwable;

/**
 * Recognises database failures and turns them into plain messages for users.
 * The real error is still written to storage/logs/laravel.log by Laravel.
 */
class DatabaseErrors
{
    /** Messages a database driver gives when it can't be reached or opened at all. */
    private const CONNECTION_HINTS = [
        'unable to open database',
        'does not exist',
        'could not find driver',
        'connection refused',
        'no such host',
        'server has gone away',
        'lost connection',
        'disk i/o error',
        'database is locked',
        'readonly database',
        'sqlstate[hy000] [2002]',
        'sqlstate[08',
    ];

    public static function isDatabaseError(Throwable $e): bool
    {
        return $e instanceof QueryException
            || $e instanceof PDOException
            || $e instanceof SQLiteDatabaseDoesNotExistException;
    }

    public static function isConnectionProblem(Throwable $e): bool
    {
        if ($e instanceof SQLiteDatabaseDoesNotExistException) {
            return true;
        }

        $message = strtolower($e->getMessage().' '.($e->getPrevious()?->getMessage() ?? ''));

        foreach (self::CONNECTION_HINTS as $hint) {
            if (str_contains($message, $hint)) {
                return true;
            }
        }

        return false;
    }

    /** The database file is locked by another program, such as DB Browser with unsaved changes. */
    public static function isLocked(Throwable $e): bool
    {
        $message = strtolower($e->getMessage().' '.($e->getPrevious()?->getMessage() ?? ''));

        return str_contains($message, 'database is locked') || str_contains($message, 'database table is locked');
    }

    /** A message a user can act on, for a write that failed. */
    public static function friendlyWriteMessage(Throwable $e, string $fallback = 'We couldn’t save that because of a database problem. Please try again.'): string
    {
        $message = strtolower($e->getMessage());

        if (self::isLocked($e)) {
            return 'The database is busy right now, so nothing was saved. Please try again in a moment.';
        }

        if (self::isConnectionProblem($e)) {
            return 'We can’t reach the database right now, so nothing was saved. Please try again in a minute.';
        }

        if (str_contains($message, 'unique constraint failed') || str_contains($message, 'duplicate entry') || str_contains($message, 'unique violation')) {
            return 'This record already exists, so it wasn’t saved again.';
        }

        if (str_contains($message, 'foreign key constraint failed') || str_contains($message, 'foreign key constraint fails') || str_contains($message, 'violates foreign key')) {
            return 'This is linked to other records, so it can’t be changed or removed.';
        }

        if (str_contains($message, 'not null constraint failed') || str_contains($message, 'cannot be null')) {
            return 'Some required information was missing, so nothing was saved.';
        }

        return $fallback;
    }
}
