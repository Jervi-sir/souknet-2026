<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Models\User;

class DeliveryPolicy
{
    public function viewAccounts(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'delivery.view_accounts');
    }

    public function manageAccounts(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'delivery.manage_accounts');
    }

    public function createShipment(User $user, DeliveryAccount $account): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $account->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'delivery.create_shipment');
    }

    public function syncTracking(User $user, DeliveryAccount $account): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $account->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'delivery.sync_tracking');
    }
}
