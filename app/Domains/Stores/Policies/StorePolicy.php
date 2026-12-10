<?php

declare(strict_types=1);

namespace App\Domains\Stores\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Stores\Models\Store;
use App\Models\User;

class StorePolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'stores.view');
    }

    public function view(User $user, Store $store): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $store->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'stores.view')
            && ($user->activeMembershipFor($organization)?->canAccessStore($store->id) ?? false);
    }

    public function create(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'stores.create');
    }

    public function update(User $user, Store $store): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $store->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'stores.update')
            && ($user->activeMembershipFor($organization)?->canAccessStore($store->id) ?? false);
    }

    public function delete(User $user, Store $store): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $store->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'stores.delete')
            && ($user->activeMembershipFor($organization)?->canAccessStore($store->id) ?? false);
    }
}
