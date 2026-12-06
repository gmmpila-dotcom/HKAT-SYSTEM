<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            // One-time notice after signing up or logging in; the layout shows it as a toast.
            'welcome' => fn () => $request->session()->get('welcome'),
            // One-time "saved / cancelled / paid" notice after an action; shown as a toast.
            'flash' => fn () => [
                'status' => $request->session()->get('status'),
            ],
            'auth' => [
                'user' => $user,
                'notifications' => $user ? [
                    'unreadCount' => $user->unreadNotifications()->count(),
                    'items' => $user->notifications()->latest()->limit(5)->get()->map(function ($notification) {
                        return [
                            'id' => $notification->id,
                            'title' => $notification->data['title'] ?? 'Notification',
                            'message' => $notification->data['message'] ?? '',
                            'url' => $notification->data['url'] ?? route('dashboard'),
                            'readAt' => $notification->read_at,
                            'createdAt' => $notification->created_at?->diffForHumans(),
                        ];
                    }),
                ] : [
                    'unreadCount' => 0,
                    'items' => [],
                ],
            ],
        ];
    }
}
