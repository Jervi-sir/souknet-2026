<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

class HandleLocale
{
    /** @var list<string> */
    public const array SUPPORTED_LOCALES = ['ar', 'fr', 'en'];

    /** @var list<string> */
    public const array RTL_LOCALES = ['ar'];

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $requested = $request->cookie('locale');
        $locale = is_string($requested) && in_array($requested, self::SUPPORTED_LOCALES, true)
            ? $requested
            : (string) config('app.locale', 'en');

        if (! in_array($locale, self::SUPPORTED_LOCALES, true)) {
            $locale = 'en';
        }

        App::setLocale($locale);
        View::share('locale', $locale);
        View::share('dir', in_array($locale, self::RTL_LOCALES, true) ? 'rtl' : 'ltr');

        return $next($request);
    }
}
