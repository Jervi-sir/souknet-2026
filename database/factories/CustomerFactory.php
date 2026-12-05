<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Domains\Customers\Models\Customer;
use App\Domains\Customers\Support\AlgerianPhoneNormalizer;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Customer>
 */
class CustomerFactory extends Factory
{
    protected $model = Customer::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $phone = '05'.fake()->unique()->numerify('########');

        return [
            'ulid' => (string) Str::ulid(),
            'organization_id' => Organization::factory(),
            'full_name' => fake()->name(),
            'phone' => $phone,
            'normalized_phone' => AlgerianPhoneNormalizer::normalize($phone),
            'email' => fake()->optional()->safeEmail(),
            'address_line' => fake()->streetAddress(),
            'tags' => [],
        ];
    }
}
