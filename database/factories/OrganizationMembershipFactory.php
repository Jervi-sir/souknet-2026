<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Organizations\Models\OrganizationMembership;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OrganizationMembership>
 */
class OrganizationMembershipFactory extends Factory
{
    protected $model = OrganizationMembership::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'organization_id' => Organization::factory(),
            'user_id' => User::factory(),
            'role' => OrganizationRole::SalesOperator,
            'status' => MembershipStatus::Active,
            'joined_at' => now()->utc(),
        ];
    }

    public function owner(): static
    {
        return $this->state(fn (): array => [
            'role' => OrganizationRole::Owner,
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (): array => [
            'role' => OrganizationRole::Admin,
        ]);
    }

    public function suspended(): static
    {
        return $this->state(fn (): array => [
            'status' => MembershipStatus::Suspended,
        ]);
    }
}
