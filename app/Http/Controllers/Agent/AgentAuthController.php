<?php

declare(strict_types=1);

namespace App\Http\Controllers\Agent;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AgentAuthController extends Controller
{
    public function create(Request $request): Response
    {
        return Inertia::render('agent/auth', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        /** @var array{email: string, password: string} $validated */
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = Str::lower(trim($validated['email']));
        $throttleKey = md5('agent-login'.implode('|', [$email, (string) $request->ip()]));

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            abort(429, "Too many login attempts. Please try again in {$seconds} seconds.");
        }

        $user = User::query()->where('email', $email)->first();

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'email' => [trans('auth.failed')],
            ]);
        }

        if (! $user->isConfirmationAgent() && ! $user->isFollowupAgent()) {
            throw ValidationException::withMessages([
                'email' => ['This account is not enrolled as an active confirmateur or suivi agent.'],
            ]);
        }

        RateLimiter::clear($throttleKey);
        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return $this->redirectToAgentWorkspace($user);
    }

    public function register(Request $request): RedirectResponse
    {
        /** @var array{name: string, email: string, password: string, role: string} $validated */
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', Password::defaults()],
            'role' => ['required', 'string', Rule::in(['confirmateur', 'suivi', 'both'])],
        ]);

        $departments = match ($validated['role']) {
            'confirmateur' => [OperationalDepartment::Confirmation->value],
            'suivi' => [OperationalDepartment::Followup->value],
            default => [OperationalDepartment::Confirmation->value, OperationalDepartment::Followup->value],
        };

        /** @var User $user */
        $user = DB::transaction(static function () use ($validated, $departments): User {
            $user = User::query()->create([
                'name' => trim($validated['name']),
                'email' => Str::lower(trim($validated['email'])),
                'password' => $validated['password'],
                'email_verified_at' => now()->utc(),
            ]);

            Agent::query()->create([
                'ulid' => (string) Str::ulid(),
                'user_id' => $user->id,
                'organization_id' => null,
                'scope' => AgentScope::PlatformShared,
                'departments' => $departments,
                'availability' => AgentAvailability::Available,
                'max_active_assignments' => 10,
                'is_active' => true,
            ]);

            return $user;
        });

        Auth::login($user);
        $request->session()->regenerate();

        return $this->redirectToAgentWorkspace($user);
    }

    private function redirectToAgentWorkspace(User $user): RedirectResponse
    {
        if ($user->isConfirmationAgent()) {
            return redirect()->route('agent.confirmation.workspace');
        }

        return redirect()->route('agent.followup.workspace');
    }
}
