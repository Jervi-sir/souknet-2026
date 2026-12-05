<?php

declare(strict_types=1);

namespace App\Domains\Products\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Products\Models\Product;
use App\Models\User;

class ProductPolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'products.view');
    }

    public function view(User $user, Product $product): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $product->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'products.view');
    }

    public function create(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'products.create');
    }

    public function update(User $user, Product $product): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $product->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'products.update');
    }
}
