<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domains\Delivery\Models\DeliveryCompany;
use Illuminate\Database\Seeder;

class DeliveryCompanySeeder extends Seeder
{
    public function run(): void
    {
        /** @var list<array{code: string, name: string, driver_key: string, base_url: string, capabilities: list<string>}> $companies */
        $companies = [
            [
                'code' => 'yalidine',
                'name' => 'Yalidine Express',
                'driver_key' => 'yalidine',
                'base_url' => 'https://api.yalidine.app/v1',
                'capabilities' => ['validate_credentials', 'create_shipment', 'find_by_reference', 'batch_tracking', 'stop_desks'],
            ],
            [
                'code' => 'zr_express',
                'name' => 'ZR Express',
                'driver_key' => 'zr_express',
                'base_url' => 'https://procolis.com/api_v1',
                'capabilities' => ['validate_credentials', 'create_shipment', 'find_by_reference', 'batch_tracking'],
            ],
            [
                'code' => 'guepex',
                'name' => 'Guepex',
                'driver_key' => 'yalidine',
                'base_url' => 'https://api.guepex.app/v1',
                'capabilities' => ['validate_credentials', 'create_shipment', 'find_by_reference', 'batch_tracking', 'stop_desks'],
            ],
            [
                'code' => 'maystro',
                'name' => 'Maystro Delivery',
                'driver_key' => 'yalidine',
                'base_url' => 'https://backend.maystro-delivery.com/api',
                'capabilities' => ['validate_credentials', 'create_shipment', 'batch_tracking'],
            ],
        ];

        foreach ($companies as $company) {
            DeliveryCompany::query()->updateOrCreate(
                ['code' => $company['code']],
                [
                    'name' => $company['name'],
                    'driver_key' => $company['driver_key'],
                    'base_url' => $company['base_url'],
                    'capabilities' => $company['capabilities'],
                    'is_active' => true,
                ],
            );
        }
    }
}
