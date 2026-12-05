<?php

declare(strict_types=1);

namespace App\Domains\Stores\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Stores\Models\LandingPage;
use App\Models\User;

class LandingPagePolicy
{
    public function viewAny(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'stores.view');
    }

    public function create(User $user): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null && $user->hasOrganizationPermission($organization, 'stores.create');
    }

    public function update(User $user, LandingPage $landingPage): bool
    {
        $organization = app(TenantContext::class)->organization();

        return $organization !== null
            && $landingPage->organization_id === $organization->id
            && $user->hasOrganizationPermission($organization, 'stores.update');
    }
}
