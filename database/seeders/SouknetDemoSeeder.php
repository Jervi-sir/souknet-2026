<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Domains\Billing\Actions\SubscribeOrganizationAction;
use App\Domains\Billing\Enums\BillingCycle;
use App\Domains\Billing\Models\Plan;
use App\Domains\Billing\Models\Subscription;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Businesses\Models\BusinessProfile;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Models\Order;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Organizations\Models\Organization;
use App\Domains\Platform\Enums\PlatformRole;
use App\Domains\Platform\Models\PlatformRoleAssignment;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Products\Models\Product;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\LandingPage;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Idempotent Algerian demo dataset for exploring the full Souknet ecosystem locally.
 *
 * Demo credentials (all use password: "password"):
 *  - Platform Admin : admin@souknet.dz
 *  - Merchant Owner : merchant@souknet.dz
 *  - Shared Agent   : agent@souknet.dz
 */
class SouknetDemoSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CatalogSeeder::class,
            DeliveryCompanySeeder::class,
            BillingPlanSeeder::class,
        ]);

        $algiers = Wilaya::query()->where('code', '16')->first();
        $oran = Wilaya::query()->where('code', '31')->first();
        $fashionCategory = BusinessCategory::query()->where('slug', 'fashion-apparel')->first()
            ?? BusinessCategory::query()->first();
        $electronicsCategory = BusinessCategory::query()->where('slug', 'electronics-tech')->first()
            ?? BusinessCategory::query()->first();

        // 1. Demo Users
        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@souknet.dz'],
            [
                'name' => 'Souknet Admin',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ],
        );

        PlatformRoleAssignment::query()->firstOrCreate([
            'user_id' => $admin->id,
            'role' => PlatformRole::Admin,
        ]);

        $merchant = User::query()->firstOrCreate(
            ['email' => 'merchant@souknet.dz'],
            [
                'name' => 'Yacine Belkacem',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ],
        );

        $agentUser = User::query()->firstOrCreate(
            ['email' => 'agent@souknet.dz'],
            [
                'name' => 'Meriem Khelifi',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ],
        );

        // 2. Shared Confirmation & Follow-Up Agent
        Agent::query()->firstOrCreate(
            [
                'user_id' => $agentUser->id,
                'scope' => AgentScope::PlatformShared,
            ],
            [
                'ulid' => (string) Str::ulid(),
                'organization_id' => null,
                'departments' => [
                    OperationalDepartment::Confirmation->value,
                    OperationalDepartment::Followup->value,
                ],
                'is_active' => true,
                'availability' => AgentAvailability::Available,
                'max_active_assignments' => 5,
            ],
        );

        // 3. Organizations
        $createOrg = app(CreateOrganizationAction::class);
        $subscribeOrg = app(SubscribeOrganizationAction::class);

        $atlasOrg = Organization::query()->where('slug', 'atlas-leather-algiers')->first()
            ?? $createOrg->execute($merchant, [
                'name' => 'Atlas Leather Algiers',
                'slug' => 'atlas-leather-algiers',
            ]);

        $oranOrg = Organization::query()->where('slug', 'oran-tech-store')->first()
            ?? $createOrg->execute($merchant, [
                'name' => 'Oran Tech Store',
                'slug' => 'oran-tech-store',
            ]);

        // Subscribe organizations to real Billing plans if they do not have one yet
        $growthPlan = Plan::query()->where('code', 'growth')->first();
        if ($growthPlan !== null && ! Subscription::query()->where('organization_id', $atlasOrg->id)->exists()) {
            $subscribeOrg->execute($atlasOrg, $growthPlan, BillingCycle::Monthly, $merchant);
        }

        $starterPlan = Plan::query()->where('code', 'starter')->first();
        if ($starterPlan !== null && ! Subscription::query()->where('organization_id', $oranOrg->id)->exists()) {
            $subscribeOrg->execute($oranOrg, $starterPlan, BillingCycle::Monthly, $merchant);
        }

        // Enable Souknet Shared Confirmation on Atlas Leather so agent@souknet.dz gets live tasks
        $settings = $atlasOrg->settings;
        $settings['confirmation'] = [
            'mode' => ConfirmationMode::SouknetShared->value,
            'max_attempts' => 4,
            'assignment_timeout_minutes' => 15,
        ];
        $atlasOrg->update(['settings' => $settings]);

        // 4. Verified Public Business Directory Profiles
        BusinessProfile::query()->firstOrCreate(
            ['organization_id' => $atlasOrg->id],
            [
                'ulid' => (string) Str::ulid(),
                'business_category_id' => $fashionCategory?->id,
                'wilaya_id' => $algiers?->id,
                'name' => 'Atlas Leather Algiers',
                'slug' => 'atlas-leather-algiers',
                'tagline' => 'Handcrafted full-grain Algerian leather goods delivered across all 58 wilayas.',
                'description' => 'Founded in Hydra, Algiers, Atlas Leather crafts timeless everyday wallets, bags, and accessories with cash-on-delivery service nationwide.',
                'phone' => '+213 550 10 20 30',
                'email' => 'contact@atlasleather.dz',
                'address_line' => '14 Rue Didouche Mourad, Hydra, Alger',
                'is_published' => true,
                'verification_status' => VerificationStatus::Verified,
                'verified_at' => now(),
            ],
        );

        BusinessProfile::query()->firstOrCreate(
            ['organization_id' => $oranOrg->id],
            [
                'ulid' => (string) Str::ulid(),
                'business_category_id' => $electronicsCategory?->id,
                'wilaya_id' => $oran?->id,
                'name' => 'Oran Tech Store',
                'slug' => 'oran-tech-store',
                'tagline' => 'Curated smart accessories and mobile tech with verified COD delivery.',
                'description' => 'Direct-to-consumer tech essentials tested in Oran with 24-hour phone confirmation and fast carrier shipping.',
                'phone' => '+213 661 40 50 60',
                'email' => 'hello@orantech.dz',
                'address_line' => 'Boulevard de la Soummam, Oran',
                'is_published' => true,
                'verification_status' => VerificationStatus::Verified,
                'verified_at' => now(),
            ],
        );

        // 5. Public Storefronts
        $atlasStore = Store::query()->firstOrCreate(
            ['subdomain' => 'atlas-leather'],
            [
                'ulid' => (string) Str::ulid(),
                'organization_id' => $atlasOrg->id,
                'name' => 'Atlas Leather',
                'slug' => 'atlas-leather',
                'status' => StoreStatus::Active,
                'is_published' => true,
            ],
        );

        $oranStore = Store::query()->firstOrCreate(
            ['subdomain' => 'oran-tech'],
            [
                'ulid' => (string) Str::ulid(),
                'organization_id' => $oranOrg->id,
                'name' => 'Oran Tech',
                'slug' => 'oran-tech',
                'status' => StoreStatus::Active,
                'is_published' => true,
            ],
        );

        // 6. Products & Inventory (Marketplace-published)
        $createProduct = app(CreateProductAction::class);

        $wallet = $this->seedProduct($createProduct, $atlasOrg, [
            'name' => 'Artisanal Leather Wallet',
            'slug' => 'artisanal-leather-wallet',
            'description' => 'Hand-stitched full-grain leather bifold wallet built for everyday durability.',
            'sku' => 'ATL-WAL-01',
            'price_minor' => 280000,
            'initial_stock' => 25,
            'is_marketplace_published' => true,
        ]);

        $this->seedProduct($createProduct, $atlasOrg, [
            'name' => 'Algiers Heritage Messenger Bag',
            'slug' => 'algiers-heritage-messenger-bag',
            'description' => 'Structured 15-inch laptop messenger bag crafted from vegetable-tanned leather.',
            'sku' => 'ATL-BAG-02',
            'price_minor' => 950000,
            'initial_stock' => 12,
            'is_marketplace_published' => true,
        ]);

        $this->seedProduct($createProduct, $atlasOrg, [
            'name' => 'Minimalist Card Holder',
            'slug' => 'minimalist-card-holder',
            'description' => 'Slim 6-slot leather card sleeve in warm espresso finish.',
            'sku' => 'ATL-CRD-03',
            'price_minor' => 160000,
            'initial_stock' => 40,
            'is_marketplace_published' => true,
        ]);

        $watch = $this->seedProduct($createProduct, $oranOrg, [
            'name' => 'Smart Watch Pro DZ',
            'slug' => 'smart-watch-pro-dz',
            'description' => 'AMOLED fitness & call smartwatch with 7-day battery life and Arabic notifications.',
            'sku' => 'ORN-WCH-01',
            'price_minor' => 790000,
            'initial_stock' => 18,
            'is_marketplace_published' => true,
        ]);

        $this->seedProduct($createProduct, $oranOrg, [
            'name' => 'Wireless ANC Earbuds',
            'slug' => 'wireless-anc-earbuds',
            'description' => 'Active noise-cancelling earbuds with USB-C fast charging case.',
            'sku' => 'ORN-EAR-02',
            'price_minor' => 540000,
            'initial_stock' => 30,
            'is_marketplace_published' => true,
        ]);

        $this->seedProduct($createProduct, $oranOrg, [
            'name' => 'Fast Powerbank 10000mAh',
            'slug' => 'fast-powerbank-10000mah',
            'description' => 'Compact 22.5W PD powerbank with digital percentage readout.',
            'sku' => 'ORN-PWR-03',
            'price_minor' => 420000,
            'initial_stock' => 35,
            'is_marketplace_published' => true,
        ]);

        // 7. Published Campaign Landing Pages
        LandingPage::query()->firstOrCreate(
            ['slug' => 'eid-leather-wallet'],
            [
                'ulid' => (string) Str::ulid(),
                'organization_id' => $atlasOrg->id,
                'store_id' => $atlasStore->id,
                'product_id' => $wallet->id,
                'title' => 'Eid Artisanal Wallet Campaign',
                'headline' => 'Handcrafted Full-Grain Leather Wallet — Special Offer',
                'subheadline' => 'Cash on delivery across all 58 wilayas with instant phone confirmation.',
                'benefits' => [
                    '100% genuine full-grain leather',
                    'Pay in cash only when you inspect your parcel',
                    '24–48h delivery to Algiers, Oran, Constantine & 55 more wilayas',
                ],
                'promo_price_minor' => 220000,
                'is_published' => true,
            ],
        );

        LandingPage::query()->firstOrCreate(
            ['slug' => 'smart-watch-dz'],
            [
                'ulid' => (string) Str::ulid(),
                'organization_id' => $oranOrg->id,
                'store_id' => $oranStore->id,
                'product_id' => $watch->id,
                'title' => 'Smart Watch Pro DZ Launch',
                'headline' => 'Smart Watch Pro DZ — Save 1,500 DZD Today',
                'subheadline' => 'Arabic notifications, Bluetooth calling, and 7-day battery.',
                'benefits' => [
                    'Full Arabic & French interface support',
                    '6-month local warranty from Oran Tech Store',
                    'Zero upfront payment — Cash on Delivery',
                ],
                'promo_price_minor' => 640000,
                'is_published' => true,
            ],
        );

        // 8. Sample COD Orders & Confirmation Queue Tasks (idempotent)
        if ($algiers !== null && ! Order::query()->where('organization_id', $atlasOrg->id)->exists()) {
            $createOrder = app(CreateOrderAction::class);
            $assignConfirmation = app(AssignPendingConfirmationTasksAction::class);

            $walletVariant = $wallet->variants()->firstOrFail();

            $createOrder->execute($atlasOrg, [
                'store_id' => $atlasStore->id,
                'source' => OrderSource::Marketplace->value,
                'customer_name' => 'Karim Boudiaf',
                'customer_phone' => '0551223344',
                'wilaya_id' => $algiers->id,
                'delivery_address' => 'Bab Ezzouar, Alger',
                'delivery_fee_minor' => 50000,
                'items' => [[
                    'product_variant_id' => $walletVariant->id,
                    'quantity' => 1,
                ]],
            ]);

            $order2 = $createOrder->execute($atlasOrg, [
                'store_id' => $atlasStore->id,
                'source' => OrderSource::LandingPage->value,
                'customer_name' => 'Amel Rahmani',
                'customer_phone' => '0662334455',
                'wilaya_id' => $oran->id ?? $algiers->id,
                'delivery_address' => 'Bir El Djir, Oran',
                'discount_minor' => 120000,
                'delivery_fee_minor' => 60000,
                'items' => [[
                    'product_variant_id' => $walletVariant->id,
                    'quantity' => 2,
                ]],
            ]);
            $order2->update([
                'metadata' => [
                    'landing_page_slug' => 'eid-leather-wallet',
                    'utm_source' => 'instagram',
                    'utm_medium' => 'paid_social',
                    'utm_campaign' => 'eid_leather_2026',
                ],
            ]);

            // Dispatch pending confirmation tasks to the shared agent so /agent/confirmation is immediately populated
            $assignConfirmation->execute(ConfirmationPoolType::SouknetShared);
        }

        if ($oran !== null && ! Order::query()->where('organization_id', $oranOrg->id)->exists()) {
            $createOrder = app(CreateOrderAction::class);
            $watchVariant = $watch->variants()->firstOrFail();

            $createOrder->execute($oranOrg, [
                'store_id' => $oranStore->id,
                'source' => OrderSource::Storefront->value,
                'customer_name' => 'Nabil Cherif',
                'customer_phone' => '0770445566',
                'wilaya_id' => $oran->id,
                'delivery_address' => 'Es Senia, Oran',
                'delivery_fee_minor' => 40000,
                'items' => [[
                    'product_variant_id' => $watchVariant->id,
                    'quantity' => 1,
                ]],
            ]);
        }
    }

    /**
     * @param  array{
     *     name: string,
     *     slug: string,
     *     description: string,
     *     sku: string,
     *     price_minor: int,
     *     initial_stock: int,
     *     is_marketplace_published: bool
     * }  $data
     */
    private function seedProduct(CreateProductAction $createProduct, Organization $org, array $data): Product
    {
        $existing = Product::query()
            ->where('organization_id', $org->id)
            ->where('slug', $data['slug'])
            ->first();

        if ($existing !== null) {
            return $existing;
        }

        $product = $createProduct->execute($org, [
            'name' => $data['name'],
            'slug' => $data['slug'],
            'description' => $data['description'],
            'sku' => $data['sku'],
            'price_minor' => $data['price_minor'],
            'initial_stock' => $data['initial_stock'],
        ]);

        if ($data['is_marketplace_published']) {
            $product->update(['is_marketplace_published' => true]);
        }

        return $product;
    }
}
