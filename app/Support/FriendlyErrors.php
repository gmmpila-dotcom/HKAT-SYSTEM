<?php

namespace App\Support;

use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/**
 * Shows HKAT's own error pages instead of Laravel's technical screens.
 *
 * - Database down: a "can't reach the database" page (always, even in debug mode).
 * - A failed save (POST, PATCH, PUT, DELETE): back to the same page with a message.
 * - 403, 404, 419, 500, 503: a friendly page with a way back.
 *
 * The page is plain HTML that never touches the database, so it still works when
 * the database is the problem. Laravel still logs every error as usual.
 */
class FriendlyErrors
{
    public static function render(Throwable $e, Request $request): ?Response
    {
        // Laravel already handles these well: form errors, "please log in", and ready-made responses.
        if ($e instanceof ValidationException || $e instanceof AuthenticationException || $e instanceof HttpResponseException) {
            return null;
        }

        if ($request->expectsJson() || $request->is('api/*') || $request->is('webhooks/*')) {
            return null;
        }

        $database = DatabaseErrors::isDatabaseError($e);
        $status = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500;

        // Only show a debug-free page for real server errors when it's a database
        // problem or the app isn't in debug mode; HTTP errors (404, 403...) always.
        if (! $database && ! ($e instanceof HttpExceptionInterface) && config('app.debug') && ! config('app.friendly_errors')) {
            return null;
        }

        $write = ! in_array($request->method(), ['GET', 'HEAD'], true);

        // A failed save: keep the user on the form, with a message in the page's banner.
        if ($write && ($database || $status === 419 || $status >= 500)) {
            $message = match (true) {
                $database => DatabaseErrors::friendlyWriteMessage($e),
                $status === 419 => 'Your session expired. Refresh the page and try again.',
                default => 'Something went wrong while saving. Please try again.',
            };

            return back()->withInput($request->except(['password', 'password_confirmation', 'current_password']))
                ->withErrors(['database' => $message]);
        }

        // An Inertia page visit: reload the page in full so the error page shows on its own.
        if ($request->header('X-Inertia') && in_array($request->method(), ['GET', 'HEAD'], true)) {
            return Inertia::location($request->fullUrl());
        }

        if ($database) {
            $status = 503;
        }

        return response()->view('errors.friendly', self::content($status, $database, $e), $status);
    }

    /** @return array<string, mixed> */
    public static function content(int $status, bool $database, ?Throwable $e = null): array
    {
        [$title, $message] = match (true) {
            $database && DatabaseErrors::isLocked($e) => ['The database is busy right now', 'Another program is using the database file at the moment, for example DB Browser with unsaved changes. Please try again in a moment.'],
            $database && DatabaseErrors::isConnectionProblem($e) => ['We can’t reach the database right now', 'Your data is safe. The app can’t connect to its database at the moment. Please try again in a minute.'],
            $database => ['We couldn’t load this page', 'The database couldn’t finish loading this page. Please try again in a minute.'],
            $status === 404 => ['That page doesn’t exist', 'The link may be old or mistyped.'],
            $status === 403 => ['You don’t have access to this page', 'This page is for a different kind of account.'],
            $status === 419 => ['Your session expired', 'Refresh the page and try again.'],
            $status === 503 => ['We’ll be right back', 'HKAT is being updated. Please try again in a few minutes.'],
            default => ['Something went wrong on our side', 'Please try again, or go back to your dashboard.'],
        };

        return [
            'status' => $status,
            'title' => $title,
            'message' => $message,
            'showRetry' => $database || $status >= 500 || $status === 419,
            'details' => $e && config('app.debug') ? class_basename($e).': '.str($e->getMessage())->limit(300) : null,
        ];
    }
}
