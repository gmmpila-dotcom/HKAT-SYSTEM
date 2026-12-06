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
    private const PER_PAGE = 20;

    public function index(Request $request): Response
    {
        $page = $request->user()->notifications()->latest()->paginate(self::PER_PAGE)->withQueryString();

        return Inertia::render('Notifications/Index', [
            'notifications' => collect($page->items())->map(fn (DatabaseNotification $notification) => [
                'id' => $notification->id,
                'data' => $notification->data,
                'read_at' => $notification->read_at?->toIso8601String(),
                'created_at' => $notification->created_at?->toIso8601String(),
                'ago' => $notification->created_at?->diffForHumans(),
            ])->values(),
            'pagination' => [
                'page' => $page->currentPage(),
                'lastPage' => $page->lastPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
                'prev' => $page->previousPageUrl(),
                'next' => $page->nextPageUrl(),
            ],
            'unreadCount' => $request->user()->unreadNotifications()->count(),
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
