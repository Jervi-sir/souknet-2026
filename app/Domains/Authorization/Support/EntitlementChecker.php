<?php

declare(strict_types=1);

namespace App\Domains\Authorization\Support;

use App\Domains\Billing\Models\Subscription;
use App\Domains\Organizations\Models\Organization;

/**
 * Evaluates subscription/plan service entitlements independently of user RBAC permissions (BR-04).
 *
 * Resolution order:
 * 1. Suspended organizations have zero entitlements.
 * 2. Explicit organization settings overrides (`settings.entitlements.<feature>`).
 * 3. Organization's latest Subscription (if present): must grant entitlements (`active`/`trialing`/`grace_period`) and include the feature on its Plan.
 * 4. Default MVP features when an organization has not yet created a subscription record.
 */
final class EntitlementChecker
{
    /** @var list<string> */
    private const array DEFAULT_MVP_FEATURES = [
        'business_directory',
        'stores',
        'products',
        'inventory',
        'customers',
        'orders',
        'merchant_confirmation',
        'souknet_confirmation',
        'delivery_integrations',
        'merchant_followup',
        'souknet_followup',
    ];

    public function hasFeature(Organization $organization, string $feature): bool
    {
        if (! $organization->isActive()) {
            return false;
        }

        /** @var array<string, bool> $overrides */
        $overrides = is_array($organization->settings['entitlements'] ?? null)
            ? $organization->settings['entitlements']
            : [];

        if (array_key_exists($feature, $overrides)) {
            return (bool) $overrides[$feature];
        }

        $latestSubscription = Subscription::query()
            ->with('plan')
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->first();

        if ($latestSubscription !== null) {
            if (! $latestSubscription->status->grantsEntitlements() || $latestSubscription->plan === null) {
                return false;
            }

            return $latestSubscription->plan->hasFeature($feature);
        }

        return in_array($feature, self::DEFAULT_MVP_FEATURES, true);
    }
}
