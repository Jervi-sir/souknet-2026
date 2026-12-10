<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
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
            $organization = $membership->organization;
            $sessionStore = $request->session()->get(TenantContext::STORE_SESSION_KEY);

            $store = null;
            if ($sessionStore === 'all') {
                $store = null;
            } elseif (is_int($sessionStore) || is_numeric($sessionStore)) {
                $store = Store::query()
                    ->where('organization_id', $organization->id)
                    ->whereKey((int) $sessionStore)
                    ->first();
            }

            if ($store === null && $sessionStore !== 'all') {
                $store = Store::query()
                    ->where('organization_id', $organization->id)
                    ->where('status', StoreStatus::Active)
                    ->orderBy('id')
                    ->first();

                if ($store !== null) {
                    $request->session()->put(TenantContext::STORE_SESSION_KEY, $store->id);
                } else {
                    $request->session()->forget(TenantContext::STORE_SESSION_KEY);
                }
            }

            $this->tenantContext->set($organization, $membership, $store);
        } elseif ($mode === 'required') {
            if ($request->expectsJson()) {
                abort(403, 'An active organization is required.');
            }

            return redirect()->route('organizations.onboarding');
        }

        return $next($request);
    }
}
