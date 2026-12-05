<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function markRead(Request $request, string $notificationId): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $notification = $user->notifications()->where('id', $notificationId)->first();
        abort_if($notification === null, 404);

        $notification->markAsRead();

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $user->unreadNotifications()->update(['read_at' => now()]);

        return back();
    }
}
