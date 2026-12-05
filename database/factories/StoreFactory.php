<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Organizations\Models\Organization;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Store>
 */
class StoreFactory extends Factory
{
    protected $model = Store::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->company().' Shop';
        $slug = Str::slug($name).'-'.fake()->unique()->numberBetween(100, 9999);

        return [
            'ulid' => (string) Str::ulid(),
            'organization_id' => Organization::factory(),
            'name' => $name,
            'slug' => $slug,
            'subdomain' => $slug,
            'status' => StoreStatus::Active,
            'is_published' => true,
            'settings' => [],
        ];
    }
}
