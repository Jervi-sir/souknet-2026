<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Organization>
 */
class OrganizationFactory extends Factory
{
    protected $model = Organization::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->company();

        return [
            'ulid' => (string) Str::ulid(),
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numberBetween(100, 9999),
            'owner_id' => User::factory(),
            'default_currency_code' => 'DZD',
            'default_locale' => 'ar',
            'timezone' => 'Africa/Algiers',
            'status' => OrganizationStatus::Active,
            'settings' => [],
        ];
    }

    public function suspended(): static
    {
        return $this->state(fn (): array => [
            'status' => OrganizationStatus::Suspended,
        ]);
    }
}
