<?php

declare(strict_types=1);

namespace App\Http\Controllers\Customer;

use App\Domains\Customers\Support\AlgerianPhoneNormalizer;
use App\Domains\Orders\Models\Order;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CustomerAuthController extends Controller
{
    public function create(Request $request): Response
    {
        $prefill = null;
        $recentOrderUlid = $request->session()->get('recent_guest_order_ulid');
        if (is_string($recentOrderUlid) && $recentOrderUlid !== '') {
            $recentOrder = Order::query()
                ->where('ulid', $recentOrderUlid)
                ->first(['ulid', 'reference', 'customer_name', 'customer_phone']);

            if ($recentOrder !== null) {
                $prefill = [
                    'name' => $recentOrder->customer_name,
                    'phone' => $recentOrder->customer_phone,
                    'order_reference' => $recentOrder->reference,
                ];
            }
        }

        return Inertia::render('customer/auth', [
            'status' => $request->session()->get('status'),
            'initialMode' => $request->query('mode') === 'register' ? 'register' : 'login',
            'prefill' => $prefill,
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        /** @var array{identifier: string, password: string} $validated */
        $validated = $request->validate([
            'identifier' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
        ]);

        $raw = trim($validated['identifier']);
        $throttleKey = md5('customer-login'.implode('|', [Str::lower($raw), (string) $request->ip()]));

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            abort(429, "Too many login attempts. Please try again in {$seconds} seconds.");
        }

        $user = null;
        if (str_contains($raw, '@')) {
            $user = User::query()->where('email', Str::lower($raw))->first();
        } else {
            $normalizedPhone = AlgerianPhoneNormalizer::normalize($raw);
            $user = User::query()->where('normalized_phone', $normalizedPhone)->first();
        }

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'identifier' => [trans('auth.failed')],
            ]);
        }

        RateLimiter::clear($throttleKey);
        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();
        $this->claimRecentGuestOrder($request, $user);

        return redirect()->intended(route('customer.dashboard', absolute: false));
    }

    public function register(Request $request): RedirectResponse
    {
        /** @var array{name: string, phone: string, email: string, password: string} $validated */
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'min:8', 'max:32'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
        ]);

        $user = User::query()->create([
            'name' => trim($validated['name']),
            'phone' => trim($validated['phone']),
            'email' => Str::lower(trim($validated['email'])),
            'password' => $validated['password'],
            'email_verified_at' => now()->utc(),
        ]);

        Auth::login($user);
        $request->session()->regenerate();
        $this->claimRecentGuestOrder($request, $user);

        return redirect()->route('customer.dashboard');
    }

    private function claimRecentGuestOrder(Request $request, User $user): void
    {
        $ulid = $request->session()->pull('recent_guest_order_ulid');
        if (! is_string($ulid) || $ulid === '') {
            return;
        }

        $order = Order::query()->where('ulid', $ulid)->first();
        if ($order === null) {
            return;
        }

        if ($order->customer_email === null && $user->email !== '') {
            $order->update(['customer_email' => $user->email]);
        }
    }
}
