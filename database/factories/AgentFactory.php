<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Agent>
 */
class AgentFactory extends Factory
{
    protected $model = Agent::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'ulid' => (string) Str::ulid(),
            'user_id' => User::factory(),
            'organization_id' => Organization::factory(),
            'scope' => AgentScope::Organization,
            'departments' => ['confirmation'],
            'is_active' => true,
            'availability' => AgentAvailability::Available,
            'max_active_assignments' => 3,
        ];
    }

    public function platformShared(): static
    {
        return $this->state(fn (): array => [
            'organization_id' => null,
            'scope' => AgentScope::PlatformShared,
        ]);
    }

    public function offline(): static
    {
        return $this->state(fn (): array => [
            'availability' => AgentAvailability::Offline,
        ]);
    }
}
