<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domains\Billing\Models\Plan;
use Illuminate\Database\Seeder;

class BillingPlanSeeder extends Seeder
{
    public function run(): void
    {
        /** @var list<array<string, mixed>> $plans */
        $plans = [
            [
                'code' => 'starter',
                'name' => 'Starter',
                'description' => 'Business Directory, Storefront, Products, Inventory, and Manual Orders.',
                'monthly_price_minor' => 0,
                'annual_price_minor' => 0,
                'currency_code' => 'DZD',
                'features' => [
                    'business_directory' => true,
                    'stores' => true,
                    'products' => true,
                    'inventory' => true,
                    'customers' => true,
                    'orders' => true,
                    'merchant_confirmation' => true,
                    'souknet_confirmation' => false,
                    'delivery_integrations' => true,
                    'merchant_followup' => true,
                    'souknet_followup' => false,
                    'custom_domains' => false,
                ],
                'limits' => [
                    'max_stores' => 1,
                    'max_monthly_orders' => 200,
                ],
            ],
            [
                'code' => 'growth',
                'name' => 'Growth',
                'description' => 'Multi-store commerce with Souknet Shared Confirmation & Follow-Up agents.',
                'monthly_price_minor' => 490000, // 4,900 DZD / mo
                'annual_price_minor' => 4900000, // 49,000 DZD / yr
                'currency_code' => 'DZD',
                'features' => [
                    'business_directory' => true,
                    'stores' => true,
                    'products' => true,
                    'inventory' => true,
                    'customers' => true,
                    'orders' => true,
                    'merchant_confirmation' => true,
                    'souknet_confirmation' => true,
                    'delivery_integrations' => true,
                    'merchant_followup' => true,
                    'souknet_followup' => true,
                    'custom_domains' => true,
                ],
                'limits' => [
                    'max_stores' => 5,
                    'max_monthly_orders' => 5000,
                ],
            ],
            [
                'code' => 'scale',
                'name' => 'Scale',
                'description' => 'High-volume merchants, agencies, and call centers with unlimited channels.',
                'monthly_price_minor' => 1290000, // 12,900 DZD / mo
                'annual_price_minor' => 12900000,
                'currency_code' => 'DZD',
                'features' => [
                    'business_directory' => true,
                    'stores' => true,
                    'products' => true,
                    'inventory' => true,
                    'customers' => true,
                    'orders' => true,
                    'merchant_confirmation' => true,
                    'souknet_confirmation' => true,
                    'delivery_integrations' => true,
                    'merchant_followup' => true,
                    'souknet_followup' => true,
                    'custom_domains' => true,
                ],
                'limits' => [
                    'max_stores' => 50,
                    'max_monthly_orders' => 100000,
                ],
            ],
        ];

        foreach ($plans as $plan) {
            Plan::query()->updateOrCreate(
                ['code' => $plan['code']],
                [
                    'name' => $plan['name'],
                    'description' => $plan['description'],
                    'monthly_price_minor' => $plan['monthly_price_minor'],
                    'annual_price_minor' => $plan['annual_price_minor'],
                    'currency_code' => $plan['currency_code'],
                    'features' => $plan['features'],
                    'limits' => $plan['limits'],
                    'is_active' => true,
                ],
            );
        }
    }
}
