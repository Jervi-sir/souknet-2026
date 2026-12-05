<?php

declare(strict_types=1);

namespace App\Domains\Customers\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Customers\Models\Customer;
use App\Models\User;

class CustomerPolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'customers.view');
    }

    public function view(User $user, Customer $customer): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $customer->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'customers.view');
    }

    public function create(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'customers.create');
    }

    public function update(User $user, Customer $customer): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $customer->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'customers.update');
    }
}
