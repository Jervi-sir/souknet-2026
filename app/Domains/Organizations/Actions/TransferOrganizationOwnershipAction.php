<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Actions;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class TransferOrganizationOwnershipAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function execute(Organization $organization, User $currentOwner, User $newOwner): Organization
    {
        if ($organization->owner_id !== $currentOwner->id) {
            throw new InvalidArgumentException('Only the current organization owner can transfer ownership.');
        }

        if ($currentOwner->id === $newOwner->id) {
            throw new InvalidArgumentException('The target user is already the organization owner.');
        }

        return DB::transaction(function () use ($organization, $currentOwner, $newOwner): Organization {
            $lockedOrg = Organization::query()->lockForUpdate()->findOrFail($organization->id);

            $currentOwnerMembership = OrganizationMembership::query()
                ->where('organization_id', $lockedOrg->id)
                ->where('user_id', $currentOwner->id)
                ->where('status', MembershipStatus::Active)
                ->lockForUpdate()
                ->firstOrFail();

            $targetMembership = OrganizationMembership::query()
                ->where('organization_id', $lockedOrg->id)
                ->where('user_id', $newOwner->id)
                ->where('status', MembershipStatus::Active)
                ->lockForUpdate()
                ->first();

            if ($targetMembership === null) {
                throw new InvalidArgumentException('The new owner must be an active member of this organization.');
            }

            // Demote current owner first so the PostgreSQL partial unique index on single active owner is never violated.
            $currentOwnerMembership->update(['role' => OrganizationRole::Admin]);
            $targetMembership->update(['role' => OrganizationRole::Owner]);
            $lockedOrg->update(['owner_id' => $newOwner->id]);

            $this->auditLogger->record(
                action: 'organization.ownership_transferred',
                actor: $currentOwner,
                organization: $lockedOrg,
                auditable: $lockedOrg,
                metadata: [
                    'previous_owner_id' => $currentOwner->id,
                    'new_owner_id' => $newOwner->id,
                ],
            );

            return $lockedOrg->refresh();
        });
    }
}
