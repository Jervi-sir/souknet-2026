<?php

declare(strict_types=1);

namespace App\Domains\Customers\Actions;

use App\Domains\Customers\Models\Customer;
use App\Domains\Customers\Support\AlgerianPhoneNormalizer;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Support\Str;

/**
 * Matches or creates a customer within an Organization using normalized Algerian phone number (UD-05).
 */
final class FindOrCreateCustomerAction
{
    /**
     * @param  array{
     *     full_name: string,
     *     phone: string,
     *     email?: string|null,
     *     wilaya_id?: int|null,
     *     commune_id?: int|null,
     *     address_line?: string|null
     * }  $data
     */
    public function execute(Organization $organization, array $data): Customer
    {
        $normalizedPhone = AlgerianPhoneNormalizer::normalize($data['phone']);

        $existing = Customer::query()
            ->where('organization_id', $organization->id)
            ->where('normalized_phone', $normalizedPhone)
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        return Customer::query()->create([
            'ulid' => (string) Str::ulid(),
            'organization_id' => $organization->id,
            'full_name' => trim($data['full_name']),
            'phone' => trim($data['phone']),
            'normalized_phone' => $normalizedPhone,
            'email' => $data['email'] ?? null,
            'wilaya_id' => $data['wilaya_id'] ?? null,
            'commune_id' => $data['commune_id'] ?? null,
            'address_line' => $data['address_line'] ?? null,
            'tags' => [],
        ]);
    }
}
