<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $notifications = $request->user()->notifications()->latest()->get()->map(function (DatabaseNotification $notification) {
            return [
                'id' => $notification->id,
                'data' => $notification->data,
                'read_at' => $notification->read_at,
                'created_at' => $notification->created_at,
            ];
        });

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications,
        ]);
    }

    /**
     * Opening a notification marks it as read and goes to the exact item it's
     * about (for example /parent/dashboard?focus=session-12).
     */
    public function open(Request $request, DatabaseNotification $notification): RedirectResponse
    {
        $this->authorizeOwner($request, $notification);

        $notification->markAsRead();

        return redirect()->to(self::localPath($notification->data['url'] ?? null) ?? route('dashboard'));
    }

    public function markAsRead(Request $request, DatabaseNotification $notification): RedirectResponse
    {
        $this->authorizeOwner($request, $notification);

        $notification->markAsRead();

        return redirect()->back();
    }

    private function authorizeOwner(Request $request, DatabaseNotification $notification): void
    {
        // Compare as numbers: the database can return the id as text.
        if ($notification->notifiable_type !== User::class || (int) $notification->notifiable_id !== (int) $request->user()->id) {
            abort(403);
        }
    }

    /**
     * Keeps only the path and query of a stored link, so it always opens on
     * this site, even if the link was saved with another host (localhost vs
     * 127.0.0.1) or someone stored an outside address.
     */
    private static function localPath(?string $url): ?string
    {
        if (! $url) {
            return null;
        }

        $parts = parse_url($url);
        $path = $parts['path'] ?? '/';

        if (! str_starts_with($path, '/') || str_starts_with($path, '//')) {
            return null;
        }

        return $path.(isset($parts['query']) ? '?'.$parts['query'] : '');
    }

    public function markAllAsRead(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return redirect()->back();
    }
}
