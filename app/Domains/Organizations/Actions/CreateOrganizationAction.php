<?php

declare(strict_types=1);

namespace App\Domains\Organizations\Actions;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class CreateOrganizationAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  array{
     *     name: string,
     *     slug?: string|null,
     *     default_currency_code?: string,
     *     default_locale?: string,
     *     timezone?: string
     * }  $data
     */
    public function execute(User $owner, array $data): Organization
    {
        return DB::transaction(function () use ($owner, $data): Organization {
            $slug = $this->resolveUniqueSlug($data['slug'] ?? $data['name']);

            $organization = Organization::query()->create([
                'ulid' => (string) Str::ulid(),
                'name' => trim($data['name']),
                'slug' => $slug,
                'owner_id' => $owner->id,
                'default_currency_code' => strtoupper($data['default_currency_code'] ?? 'DZD'),
                'default_locale' => $data['default_locale'] ?? 'ar',
                'timezone' => $data['timezone'] ?? 'Africa/Algiers',
                'status' => OrganizationStatus::Active,
                'settings' => [],
            ]);

            OrganizationMembership::query()->create([
                'organization_id' => $organization->id,
                'user_id' => $owner->id,
                'role' => OrganizationRole::Owner,
                'status' => MembershipStatus::Active,
                'joined_at' => now()->utc(),
            ]);

            $this->auditLogger->record(
                action: 'organization.created',
                actor: $owner,
                organization: $organization,
                auditable: $organization,
                metadata: ['slug' => $organization->slug],
            );

            return $organization;
        });
    }

    private function resolveUniqueSlug(string $seed): string
    {
        $base = Str::slug($seed);
        if ($base === '') {
            $base = 'org';
        }

        $candidate = $base;
        $suffix = 1;

        while (Organization::query()->where('slug', $candidate)->exists()) {
            $suffix++;
            $candidate = "{$base}-{$suffix}";
        }

        return $candidate;
    }
}
