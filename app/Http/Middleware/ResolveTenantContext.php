<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\OrganizationMembership;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Resolves and verifies the authenticated user's active Organization context.
 * Never trusts client-supplied organization IDs without verifying an active membership.
 */
class ResolveTenantContext
{
    public function __construct(
        private readonly TenantContext $tenantContext,
    ) {}

    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, string $mode = 'optional'): Response
    {
        $this->tenantContext->clear();

        $user = $request->user();
        if ($user === null) {
            return $next($request);
        }

        $sessionOrgId = $request->session()->get(TenantContext::SESSION_KEY);

        $membership = null;
        if (is_int($sessionOrgId) || is_numeric($sessionOrgId)) {
            $membership = OrganizationMembership::query()
                ->with('organization')
                ->where('user_id', $user->id)
                ->where('organization_id', (int) $sessionOrgId)
                ->where('status', MembershipStatus::Active)
                ->whereHas('organization', static fn ($query) => $query->where('status', OrganizationStatus::Active))
                ->first();
        }

        if ($membership === null) {
            $membership = OrganizationMembership::query()
                ->with('organization')
                ->where('user_id', $user->id)
                ->where('status', MembershipStatus::Active)
                ->whereHas('organization', static fn ($query) => $query->where('status', OrganizationStatus::Active))
                ->orderBy('id')
                ->first();

            if ($membership !== null) {
                $request->session()->put(TenantContext::SESSION_KEY, $membership->organization_id);
            } else {
                $request->session()->forget(TenantContext::SESSION_KEY);
            }
        }

        if ($membership !== null && $membership->organization !== null) {
            $this->tenantContext->set($membership->organization, $membership);
        } elseif ($mode === 'required') {
            if ($request->expectsJson()) {
                abort(403, 'An active organization is required.');
            }

            return redirect()->route('organizations.onboarding');
        }

        return $next($request);
    }
}
