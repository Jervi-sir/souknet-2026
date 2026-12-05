<?php

declare(strict_types=1);

namespace App\Domains\Businesses\Policies;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Models\User;

class BusinessProfilePolicy
{
    public function manage(User $user, ?BusinessProfile $profile = null): bool
    {
        $organization = app(TenantContext::class)->organization();
        if ($organization === null) {
            return false;
        }

        if ($profile !== null && $profile->organization_id !== $organization->id) {
            return false;
        }

        return $user->hasOrganizationPermission($organization, 'business_profile.manage');
    }
}
