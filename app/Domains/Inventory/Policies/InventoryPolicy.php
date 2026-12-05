<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Inventory\Models\InventoryItem;
use App\Models\User;

class InventoryPolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'inventory.view');
    }

    public function adjust(User $user, InventoryItem $inventoryItem): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $inventoryItem->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'inventory.adjust');
    }

    public function inspectReturns(User $user, InventoryItem $inventoryItem): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $inventoryItem->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'inventory.inspect_returns');
    }
}
