<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Policies;

use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;

class OrganizationPolicy
{
    public function view(User $user, Organization $organization): bool
    {
        return $user->hasOrganizationPermission($organization, 'organizations.view');
    }

    public function update(User $user, Organization $organization): bool
    {
        return $user->hasOrganizationPermission($organization, 'organizations.update');
    }

    public function manageMembers(User $user, Organization $organization): bool
    {
        return $user->hasOrganizationPermission($organization, 'organizations.manage_members');
    }

    public function transferOwnership(User $user, Organization $organization): bool
    {
        $membership = $user->activeMembershipFor($organization);

        return $membership !== null
            && $membership->role === OrganizationRole::Owner
            && $organization->owner_id === $user->id;
    }
}
