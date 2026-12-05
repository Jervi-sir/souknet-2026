<?php

declare(strict_types=1);

namespace App\Domains\Authorization\Support;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use RuntimeException;

/**
 * Request- or job-scoped container holding the verified active Organization context.
 */
final class TenantContext
{
    public const string SESSION_KEY = 'active_organization_id';

    private ?Organization $organization = null;

    private ?OrganizationMembership $membership = null;

    public function set(Organization $organization, ?OrganizationMembership $membership = null): void
    {
        $this->organization = $organization;
        $this->membership = $membership;
    }

    public function clear(): void
    {
        $this->organization = null;
        $this->membership = null;
    }

    public function hasOrganization(): bool
    {
        return $this->organization !== null;
    }

    public function organization(): ?Organization
    {
        return $this->organization;
    }

    public function organizationOrFail(): Organization
    {
        if ($this->organization === null) {
            throw new RuntimeException('No active organization context has been resolved.');
        }

        return $this->organization;
    }

    public function organizationId(): ?int
    {
        return $this->organization?->id;
    }

    public function membership(): ?OrganizationMembership
    {
        return $this->membership;
    }
}
