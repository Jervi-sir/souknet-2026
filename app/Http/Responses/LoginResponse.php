<?php

declare(strict_types=1);

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

final class LoginResponse implements LoginResponseContract
{
    public function toResponse($request): Response
    {
        /** @var Request $request */
        $user = $request->user();

        if ($user !== null && $user->isDedicatedConfirmationAgent()) {
            return $request->wantsJson()
                ? new JsonResponse(['two_factor' => false], 200)
                : redirect()->route('agent.confirmation.workspace');
        }

        if ($user !== null && $user->isCustomerOnly()) {
            return $request->wantsJson()
                ? new JsonResponse(['two_factor' => false], 200)
                : redirect()->route('customer.dashboard');
        }

        return $request->wantsJson()
            ? new JsonResponse(['two_factor' => false], 200)
            : $this->defaultRedirect();
    }

    private function defaultRedirect(): RedirectResponse
    {
        return redirect()->intended(Fortify::redirects('login'));
    }
}
