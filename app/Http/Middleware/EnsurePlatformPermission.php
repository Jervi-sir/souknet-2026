<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Enforces explicit platform-level permission checks (no silent super-admin bypass).
 */
class EnsurePlatformPermission
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        abort_unless($user !== null && $user->hasPlatformPermission($permission), 403);

        return $next($request);
    }
}
