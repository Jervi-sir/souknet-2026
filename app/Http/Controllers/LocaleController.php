<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Middleware\HandleLocale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        /** @var array{locale: string} $validated */
        $validated = $request->validate([
            'locale' => ['required', 'string', Rule::in(HandleLocale::SUPPORTED_LOCALES)],
        ]);

        return back()->withCookie(cookie('locale', $validated['locale'], 60 * 24 * 365, '/', null, null, false));
    }
}
