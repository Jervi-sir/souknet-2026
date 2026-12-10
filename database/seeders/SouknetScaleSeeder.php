<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Businesses\Enums\VerificationStatus;
use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Enums\DeliveryStatus;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Orders\Enums\PaymentStatus;
use App\Domains\Organizations\Enums\MembershipStatus;
use App\Domains\Organizations\Enums\OrganizationRole;
use App\Domains\Organizations\Enums\OrganizationStatus;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Stores\Enums\StoreStatus;
use Faker\Factory as FakerFactory;
use Faker\Generator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * High-volume realistic Faker seeder for Souknet.
 *
 * Run with:
 *   php artisan db:seed --class=SouknetScaleSeeder
 *
 * Adjust the constants below to scale up or down as needed.
 */
class SouknetScaleSeeder extends Seeder
{
    // ── Target Volumes ────────────────────────────────────────────────────────
    public const ORGANIZATIONS_COUNT = 100;

    public const MIN_STORES_PER_ORG = 1;

    public const MAX_STORES_PER_ORG = 4;

    public const MIN_PRODUCTS_PER_STORE = 10;

    public const MAX_PRODUCTS_PER_STORE = 50;

    public const AGENTS_COUNT = 2000;

    public const CUSTOMERS_COUNT = 8000;

    public const ORDERS_COUNT = 16000;

    /** Percentage of organizations promoted into the public Business Directory. */
    public const DIRECTORY_PROMOTION_RATE = 65;

    /** Percentage of products published into the public Souknet Marketplace. */
    public const MARKETPLACE_PUBLISH_RATE = 45;

    private const INSERT_CHUNK_SIZE = 500;

    private Generator $faker;

    private string $hashedPassword;

    private string $nowIso;

    /** @var list<array{id: int, code: string, name_fr: string}> */
    private array $wilayas = [];

    /** @var array<int, list<array{id: int, name_fr: string}>> */
    private array $communesByWilaya = [];

    /** @var list<int> */
    private array $categoryIds = [];

    public function run(): void
    {
        $this->faker = FakerFactory::create('fr_FR');
        $this->hashedPassword = Hash::make('password');
        $this->nowIso = now()->utc()->toDateTimeString();

        $this->ensureBaseCatalogs();

        // 1. Organizations, owners, memberships, and promoted Business Directory profiles
        $organizations = $this->seedOrganizationsAndDirectory();

        // 2. Stores (1..4 per organization)
        $storesByOrg = $this->seedStores($organizations);

        // 3. Agents (2,000 confirmateur & suivi agents)
        $this->seedAgents($organizations);

        // 4. Products (10..50 per store), default variants, inventory items, and store/marketplace publications
        $variantsByOrg = $this->seedProductsAndInventory($storesByOrg);

        // 5. Customers (8,000 across organizations with unique Algerian phones per org)
        $customersByOrg = $this->seedCustomers($organizations);

        // 6. Orders (16,000 across varied lifecycles), order items, and confirmation queue tasks
        $this->seedOrdersAndItems($organizations, $storesByOrg, $variantsByOrg, $customersByOrg);

        $this->command?->info('SouknetScaleSeeder completed successfully!');
    }

    // =========================================================================
    // STEP 0: Base Catalogs (Wilayas, Communes, Categories, Carriers, Plans)
    // =========================================================================

    private function ensureBaseCatalogs(): void
    {
        if (Wilaya::query()->count() === 0 || BusinessCategory::query()->count() === 0) {
            $this->call(CatalogSeeder::class);
            $this->call(DeliveryCompanySeeder::class);
            $this->call(BillingPlanSeeder::class);
        }

        $this->wilayas = array_values(Wilaya::query()
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => [
                'id' => $w->id,
                'code' => $w->code,
                'name_fr' => $w->name_fr,
            ])
            ->all());

        Commune::query()
            ->get(['id', 'wilaya_id', 'name_fr'])
            ->each(function (Commune $c): void {
                $this->communesByWilaya[$c->wilaya_id][] = [
                    'id' => $c->id,
                    'name_fr' => $c->name_fr,
                ];
            });

        $this->categoryIds = array_values(array_map(
            static fn (mixed $id): int => (int) $id,
            BusinessCategory::query()->pluck('id')->all(),
        ));
    }

    // =========================================================================
    // STEP 1: Organizations, Owner Users, Memberships & Business Directory
    // =========================================================================

    /**
     * @return list<array{id: int, name: string, owner_id: int}>
     */
    private function seedOrganizationsAndDirectory(): array
    {
        $this->command?->info('Seeding '.self::ORGANIZATIONS_COUNT.' organizations, owners & business directory profiles...');

        $runTag = strtolower(Str::random(5));
        $userRows = [];

        for ($i = 1; $i <= self::ORGANIZATIONS_COUNT; $i++) {
            $userRows[] = [
                'name' => $this->faker->name(),
                'email' => "merchant-{$runTag}-{$i}@souknet-scale.dz",
                'email_verified_at' => $this->nowIso,
                'password' => $this->hashedPassword,
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];
        }

        $this->insertInChunks('users', $userRows);

        /** @var list<int> $ownerIds */
        $ownerIds = DB::table('users')
            ->where('email', 'like', "merchant-{$runTag}-%@souknet-scale.dz")
            ->orderBy('id')
            ->pluck('id')
            ->all();

        $orgRows = [];
        $orgUlids = [];
        foreach ($ownerIds as $idx => $ownerId) {
            $num = $idx + 1;
            $companyName = $this->faker->company().' DZ';
            $ulid = (string) Str::ulid();
            $orgUlids[] = $ulid;

            $orgRows[] = [
                'ulid' => $ulid,
                'name' => $companyName,
                'slug' => Str::slug($companyName)."-{$runTag}-{$num}",
                'owner_id' => $ownerId,
                'default_currency_code' => 'DZD',
                'default_locale' => $num % 3 === 0 ? 'fr' : 'ar',
                'timezone' => 'Africa/Algiers',
                'status' => OrganizationStatus::Active->value,
                'settings' => json_encode([
                    'confirmation' => [
                        'mode' => $num % 2 === 0 ? 'souknet_shared' : 'merchant',
                        'max_attempts' => 3,
                    ],
                ], JSON_THROW_ON_ERROR),
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];
        }

        $this->insertInChunks('organizations', $orgRows);

        $organizations = array_values(DB::table('organizations')
            ->whereIn('ulid', $orgUlids)
            ->orderBy('id')
            ->get(['id', 'name', 'owner_id'])
            ->map(static fn (object $row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'owner_id' => (int) $row->owner_id,
            ])
            ->all());

        $membershipRows = [];
        $directoryRows = [];

        foreach ($organizations as $idx => $org) {
            $membershipRows[] = [
                'organization_id' => $org['id'],
                'user_id' => $org['owner_id'],
                'role' => OrganizationRole::Owner->value,
                'status' => MembershipStatus::Active->value,
                'joined_at' => $this->nowIso,
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];

            // Promote ~65% of organizations into the public Business Directory
            if (random_int(1, 100) <= self::DIRECTORY_PROMOTION_RATE) {
                $wilaya = $this->randomWilaya();
                $commune = $this->randomCommune($wilaya['id']);
                $verificationRoll = random_int(1, 100);
                $verification = match (true) {
                    $verificationRoll <= 55 => VerificationStatus::Verified,
                    $verificationRoll <= 80 => VerificationStatus::Pending,
                    default => VerificationStatus::Unverified,
                };

                $directoryRows[] = [
                    'ulid' => (string) Str::ulid(),
                    'organization_id' => $org['id'],
                    'business_category_id' => $this->categoryIds !== []
                        ? $this->categoryIds[array_rand($this->categoryIds)]
                        : null,
                    'wilaya_id' => $wilaya['id'],
                    'commune_id' => $commune['id'] ?? null,
                    'name' => $org['name'],
                    'slug' => Str::slug($org['name'])."-dir-{$runTag}-".($idx + 1),
                    'tagline' => $this->faker->sentence(6),
                    'description' => $this->faker->paragraph(2),
                    'phone' => $this->randomAlgerianPhone(),
                    'email' => "contact-{$runTag}-".($idx + 1).'@souknet-scale.dz',
                    'website_url' => null,
                    'address_line' => $this->faker->streetAddress(),
                    'opening_hours' => '{}',
                    'social_links' => '{}',
                    'is_published' => true,
                    'verification_status' => $verification->value,
                    'verified_at' => $verification === VerificationStatus::Verified ? $this->nowIso : null,
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];
            }
        }

        $this->insertInChunks('organization_memberships', $membershipRows);
        $this->insertInChunks('business_profiles', $directoryRows);

        $this->command?->info('  -> '.count($organizations).' organizations & '.count($directoryRows).' directory profiles created.');

        return $organizations;
    }

    // =========================================================================
    // STEP 2: Stores (1 to 4 per Organization)
    // =========================================================================

    /**
     * @param  list<array{id: int, name: string, owner_id: int}>  $organizations
     * @return array<int, list<array{id: int, organization_id: int, name: string}>>
     */
    private function seedStores(array $organizations): array
    {
        $this->command?->info('Seeding '.self::MIN_STORES_PER_ORG.'-'.self::MAX_STORES_PER_ORG.' stores per organization...');

        $runTag = strtolower(Str::random(5));
        $storeRows = [];
        $storeUlids = [];
        $counter = 0;

        foreach ($organizations as $org) {
            $storeCount = random_int(self::MIN_STORES_PER_ORG, self::MAX_STORES_PER_ORG);

            for ($s = 1; $s <= $storeCount; $s++) {
                $counter++;
                $ulid = (string) Str::ulid();
                $storeUlids[] = $ulid;
                $storeName = $s === 1
                    ? $org['name'].' Store'
                    : $org['name'].' '.ucfirst($this->faker->word())." #{$s}";

                $isActive = random_int(1, 100) <= 92;
                $isPublished = $isActive && random_int(1, 100) <= 85;

                $storeRows[] = [
                    'ulid' => $ulid,
                    'organization_id' => $org['id'],
                    'name' => $storeName,
                    'slug' => "store-{$s}-{$runTag}",
                    'subdomain' => "s-{$runTag}-{$counter}",
                    'status' => $isActive ? StoreStatus::Active->value : StoreStatus::Disabled->value,
                    'is_published' => $isPublished,
                    'settings' => '{}',
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];
            }
        }

        $this->insertInChunks('stores', $storeRows);

        $storesByOrg = [];
        DB::table('stores')
            ->whereIn('ulid', $storeUlids)
            ->orderBy('id')
            ->get(['id', 'organization_id', 'name'])
            ->each(static function (object $row) use (&$storesByOrg): void {
                $orgId = (int) $row->organization_id;
                $storesByOrg[$orgId][] = [
                    'id' => (int) $row->id,
                    'organization_id' => $orgId,
                    'name' => (string) $row->name,
                ];
            });

        $this->command?->info("  -> {$counter} stores created.");

        return $storesByOrg;
    }

    // =========================================================================
    // STEP 3: Agents (2,000 Confirmateur & Suivi Agents)
    // =========================================================================

    /**
     * @param  list<array{id: int, name: string, owner_id: int}>  $organizations
     */
    private function seedAgents(array $organizations): void
    {
        $this->command?->info('Seeding '.self::AGENTS_COUNT.' agents (confirmateur & suivi)...');

        $runTag = strtolower(Str::random(5));
        $userRows = [];

        for ($i = 1; $i <= self::AGENTS_COUNT; $i++) {
            $userRows[] = [
                'name' => $this->faker->name(),
                'email' => "agent-{$runTag}-{$i}@souknet-scale.dz",
                'email_verified_at' => $this->nowIso,
                'password' => $this->hashedPassword,
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];
        }

        $this->insertInChunks('users', $userRows);

        /** @var list<int> $agentUserIds */
        $agentUserIds = DB::table('users')
            ->where('email', 'like', "agent-{$runTag}-%@souknet-scale.dz")
            ->orderBy('id')
            ->pluck('id')
            ->all();

        $orgIds = array_column($organizations, 'id');
        $agentRows = [];
        $membershipRows = [];

        foreach ($agentUserIds as $userId) {
            // 50% Confirmateur, 35% Suivi, 15% Both
            $deptRoll = random_int(1, 100);
            if ($deptRoll <= 50) {
                $departments = [OperationalDepartment::Confirmation->value];
                $orgRole = OrganizationRole::ConfirmationAgent->value;
            } elseif ($deptRoll <= 85) {
                $departments = [OperationalDepartment::Followup->value];
                $orgRole = OrganizationRole::FollowupAgent->value;
            } else {
                $departments = [
                    OperationalDepartment::Confirmation->value,
                    OperationalDepartment::Followup->value,
                ];
                $orgRole = OrganizationRole::ConfirmationAgent->value;
            }

            // 40% Souknet platform-shared pool, 60% organization-employed
            $isShared = random_int(1, 100) <= 40;
            $orgId = $isShared ? null : $orgIds[array_rand($orgIds)];

            $availRoll = random_int(1, 100);
            $availability = match (true) {
                $availRoll <= 70 => AgentAvailability::Available->value,
                $availRoll <= 85 => AgentAvailability::Busy->value,
                default => AgentAvailability::Offline->value,
            };

            $agentRows[] = [
                'ulid' => (string) Str::ulid(),
                'user_id' => $userId,
                'organization_id' => $orgId,
                'scope' => $isShared ? AgentScope::PlatformShared->value : AgentScope::Organization->value,
                'departments' => json_encode($departments, JSON_THROW_ON_ERROR),
                'is_active' => random_int(1, 100) <= 95,
                'availability' => $availability,
                'max_active_assignments' => random_int(3, 10),
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];

            if ($orgId !== null) {
                $membershipRows[] = [
                    'organization_id' => $orgId,
                    'user_id' => $userId,
                    'role' => $orgRole,
                    'status' => MembershipStatus::Active->value,
                    'joined_at' => $this->nowIso,
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];
            }
        }

        $this->insertInChunks('agents', $agentRows);
        $this->insertInChunks('organization_memberships', $membershipRows);

        $this->command?->info('  -> '.count($agentRows).' agents created ('.count($membershipRows).' org-scoped, '.(count($agentRows) - count($membershipRows)).' shared).');
    }

    // =========================================================================
    // STEP 4: Products (10 to 50 per Store), Variants, Inventory & Publications
    // =========================================================================

    /**
     * @param  array<int, list<array{id: int, organization_id: int, name: string}>>  $storesByOrg
     * @return array<int, list<array{variant_id: int, product_id: int, product_name: string, variant_name: string, sku: string, price_minor: int}>>
     */
    private function seedProductsAndInventory(array $storesByOrg): array
    {
        $this->command?->info('Seeding '.self::MIN_PRODUCTS_PER_STORE.'-'.self::MAX_PRODUCTS_PER_STORE.' products per store (with variants, stock & marketplace)...');

        $runTag = strtolower(Str::random(5));
        $adjectives = ['Premium', 'Classic', 'Urban', 'Pro', 'Atlas', 'Sahara', 'Sport', 'Slim', 'Eco', 'Royal'];
        $nouns = ['Jacket', 'Sneakers', 'Watch', 'Backpack', 'Headphones', 'Perfume', 'Wallet', 'Sunglasses', 'Lamp', 'Mixer', 'Hoodie', 'Smartband', 'Boots', 'Mug'];

        $productRows = [];
        $productMeta = []; // ulid => [org_id, store_id, name, sku, price_minor]
        $globalSeq = 0;

        foreach ($storesByOrg as $orgId => $stores) {
            foreach ($stores as $store) {
                $productCount = random_int(self::MIN_PRODUCTS_PER_STORE, self::MAX_PRODUCTS_PER_STORE);

                for ($p = 1; $p <= $productCount; $p++) {
                    $globalSeq++;
                    $ulid = (string) Str::ulid();
                    $productName = $adjectives[array_rand($adjectives)].' '.$nouns[array_rand($nouns)]." #{$globalSeq}";
                    $priceDzd = random_int(15, 250) * 100; // 1,500 DZD .. 25,000 DZD
                    $priceMinor = $priceDzd * 100;
                    $sku = strtoupper("SK-{$runTag}-{$globalSeq}");
                    $inMarketplace = random_int(1, 100) <= self::MARKETPLACE_PUBLISH_RATE;

                    $productRows[] = [
                        'ulid' => $ulid,
                        'organization_id' => $orgId,
                        'name' => $productName,
                        'slug' => Str::slug($productName)."-{$runTag}",
                        'description' => $this->faker->sentence(12),
                        'status' => ProductStatus::Active->value,
                        'is_marketplace_published' => $inMarketplace,
                        'track_inventory' => true,
                        'allow_overselling' => false,
                        'metadata' => json_encode(['themes' => ['editorial', 'bold']], JSON_THROW_ON_ERROR),
                        'created_at' => $this->nowIso,
                        'updated_at' => $this->nowIso,
                    ];

                    $productMeta[$ulid] = [
                        'organization_id' => $orgId,
                        'store_id' => $store['id'],
                        'name' => $productName,
                        'sku' => $sku,
                        'price_minor' => $priceMinor,
                    ];
                }
            }
        }

        $this->insertInChunks('products', $productRows);

        // Fetch inserted product IDs in chunks by ULID
        $variantRows = [];
        $publicationRows = [];
        $skuMeta = []; // sku => [org_id, product_id, product_name, price_minor]

        foreach (array_chunk(array_keys($productMeta), 1000) as $ulidChunk) {
            $insertedProducts = DB::table('products')
                ->whereIn('ulid', $ulidChunk)
                ->get(['id', 'ulid']);

            foreach ($insertedProducts as $row) {
                $meta = $productMeta[(string) $row->ulid];
                $productId = (int) $row->id;

                $variantRows[] = [
                    'organization_id' => $meta['organization_id'],
                    'product_id' => $productId,
                    'sku' => $meta['sku'],
                    'name' => 'Standard',
                    'is_default' => true,
                    'price_minor' => $meta['price_minor'],
                    'compare_at_price_minor' => $meta['price_minor'] + 50000,
                    'currency_code' => 'DZD',
                    'options' => '{}',
                    'is_active' => true,
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];

                $publicationRows[] = [
                    'organization_id' => $meta['organization_id'],
                    'store_id' => $meta['store_id'],
                    'product_id' => $productId,
                    'is_published' => true,
                    'price_override_minor' => null,
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];

                $skuMeta[$meta['sku']] = [
                    'organization_id' => $meta['organization_id'],
                    'product_id' => $productId,
                    'product_name' => $meta['name'],
                    'price_minor' => $meta['price_minor'],
                ];
            }
        }

        $this->insertInChunks('product_variants', $variantRows);
        $this->insertInChunks('store_product_publications', $publicationRows);

        // Seed inventory_items for every variant & build lookup for order seeding
        $inventoryRows = [];
        $variantsByOrg = [];

        foreach (array_chunk(array_keys($skuMeta), 1000) as $skuChunk) {
            $insertedVariants = DB::table('product_variants')
                ->whereIn('sku', $skuChunk)
                ->get(['id', 'sku', 'organization_id', 'product_id', 'name', 'price_minor']);

            foreach ($insertedVariants as $v) {
                $orgId = (int) $v->organization_id;
                $sku = (string) $v->sku;
                $meta = $skuMeta[$sku];

                $inventoryRows[] = [
                    'organization_id' => $orgId,
                    'product_variant_id' => (int) $v->id,
                    'physical_qty' => random_int(25, 250),
                    'reserved_qty' => 0,
                    'damaged_qty' => 0,
                    'created_at' => $this->nowIso,
                    'updated_at' => $this->nowIso,
                ];

                $variantsByOrg[$orgId][] = [
                    'variant_id' => (int) $v->id,
                    'product_id' => (int) $v->product_id,
                    'product_name' => $meta['product_name'],
                    'variant_name' => (string) $v->name,
                    'sku' => $sku,
                    'price_minor' => (int) $v->price_minor,
                ];
            }
        }

        $this->insertInChunks('inventory_items', $inventoryRows);

        $this->command?->info('  -> '.count($productRows).' products, variants & inventory items created.');

        return $variantsByOrg;
    }

    // =========================================================================
    // STEP 5: Customers (8,000 Distributed Across Organizations)
    // =========================================================================

    /**
     * @param  list<array{id: int, name: string, owner_id: int}>  $organizations
     * @return array<int, list<array{id: int, organization_id: int, full_name: string, phone: string, email: string|null, wilaya_id: int, wilaya_name: string, commune_id: int|null, commune_name: string|null, address_line: string}>>
     */
    private function seedCustomers(array $organizations): array
    {
        $this->command?->info('Seeding '.self::CUSTOMERS_COUNT.' customers...');

        $orgIds = array_column($organizations, 'id');
        $orgCount = count($orgIds);
        $customerRows = [];
        $customerUlids = [];
        $phoneBase = random_int(500000000, 580000000); // guarantees unique Algerian numbers per run

        for ($i = 1; $i <= self::CUSTOMERS_COUNT; $i++) {
            $orgId = $orgIds[($i - 1) % $orgCount];
            $wilaya = $this->randomWilaya();
            $commune = $this->randomCommune($wilaya['id']);
            $phoneDigits = (string) ($phoneBase + $i);
            $localPhone = '0'.$phoneDigits;
            $normalizedPhone = '+213'.$phoneDigits;
            $ulid = (string) Str::ulid();
            $customerUlids[] = $ulid;

            $customerRows[] = [
                'ulid' => $ulid,
                'organization_id' => $orgId,
                'full_name' => $this->faker->name(),
                'phone' => $localPhone,
                'normalized_phone' => $normalizedPhone,
                'email' => $i % 3 === 0 ? $this->faker->safeEmail() : null,
                'wilaya_id' => $wilaya['id'],
                'commune_id' => $commune['id'] ?? null,
                'address_line' => $this->faker->streetAddress(),
                'notes' => null,
                'tags' => '[]',
                'created_at' => $this->nowIso,
                'updated_at' => $this->nowIso,
            ];
        }

        $this->insertInChunks('customers', $customerRows);

        $wilayaMap = [];
        foreach ($this->wilayas as $w) {
            $wilayaMap[$w['id']] = $w['name_fr'];
        }
        $communeMap = [];
        foreach ($this->communesByWilaya as $list) {
            foreach ($list as $c) {
                $communeMap[$c['id']] = $c['name_fr'];
            }
        }

        $customersByOrg = [];
        foreach (array_chunk($customerUlids, 1000) as $ulidChunk) {
            $rows = DB::table('customers')
                ->whereIn('ulid', $ulidChunk)
                ->get(['id', 'organization_id', 'full_name', 'phone', 'email', 'wilaya_id', 'commune_id', 'address_line']);

            foreach ($rows as $row) {
                $orgId = (int) $row->organization_id;
                $wId = (int) $row->wilaya_id;
                $cId = $row->commune_id !== null ? (int) $row->commune_id : null;

                $customersByOrg[$orgId][] = [
                    'id' => (int) $row->id,
                    'organization_id' => $orgId,
                    'full_name' => (string) $row->full_name,
                    'phone' => (string) $row->phone,
                    'email' => $row->email !== null ? (string) $row->email : null,
                    'wilaya_id' => $wId,
                    'wilaya_name' => $wilayaMap[$wId] ?? 'Alger',
                    'commune_id' => $cId,
                    'commune_name' => $cId !== null ? ($communeMap[$cId] ?? null) : null,
                    'address_line' => (string) $row->address_line,
                ];
            }
        }

        $this->command?->info('  -> '.self::CUSTOMERS_COUNT.' customers created.');

        return $customersByOrg;
    }

    // =========================================================================
    // STEP 6: Orders (16,000), Order Items & Confirmation Queue Tasks
    // =========================================================================

    /**
     * @param  list<array{id: int, name: string, owner_id: int}>  $organizations
     * @param  array<int, list<array{id: int, organization_id: int, name: string}>>  $storesByOrg
     * @param  array<int, list<array{variant_id: int, product_id: int, product_name: string, variant_name: string, sku: string, price_minor: int}>>  $variantsByOrg
     * @param  array<int, list<array{id: int, organization_id: int, full_name: string, phone: string, email: string|null, wilaya_id: int, wilaya_name: string, commune_id: int|null, commune_name: string|null, address_line: string}>>  $customersByOrg
     */
    private function seedOrdersAndItems(
        array $organizations,
        array $storesByOrg,
        array $variantsByOrg,
        array $customersByOrg,
    ): void {
        $this->command?->info('Seeding '.self::ORDERS_COUNT.' orders, order items & confirmation tasks...');

        $orgIds = array_column($organizations, 'id');
        $orgCount = count($orgIds);
        $sources = [
            OrderSource::Storefront->value,
            OrderSource::Marketplace->value,
            OrderSource::LandingPage->value,
            OrderSource::Manual->value,
            OrderSource::Api->value,
        ];

        $runTag = strtoupper(Str::random(4));
        $batchSize = 1000;
        $totalOrders = self::ORDERS_COUNT;

        for ($offset = 0; $offset < $totalOrders; $offset += $batchSize) {
            $orderRows = [];
            $pendingItemsByUlid = [];
            $queuedTaskByUlid = [];
            $batchUlids = [];
            $limit = min($offset + $batchSize, $totalOrders);

            for ($i = $offset + 1; $i <= $limit; $i++) {
                $orgId = $orgIds[($i - 1) % $orgCount];
                $stores = $storesByOrg[$orgId] ?? [];
                $variants = $variantsByOrg[$orgId] ?? [];
                $customers = $customersByOrg[$orgId] ?? [];

                if ($stores === [] || $variants === [] || $customers === []) {
                    continue;
                }

                $store = $stores[array_rand($stores)];
                $customer = $customers[array_rand($customers)];
                $lifecycle = $this->randomOrderLifecycle();
                $deliveryType = random_int(1, 100) <= 65 ? 'home' : 'desk';
                $deliveryFeeMinor = $deliveryType === 'desk' ? 40000 : 60000;

                // Pick 1..3 line items
                $itemCount = random_int(1, min(3, count($variants)));
                $subtotalMinor = 0;
                $lines = [];

                for ($k = 0; $k < $itemCount; $k++) {
                    $variant = $variants[array_rand($variants)];
                    $qty = random_int(1, 3);
                    $lineTotal = $variant['price_minor'] * $qty;
                    $subtotalMinor += $lineTotal;

                    $lines[] = [
                        'organization_id' => $orgId,
                        'product_id' => $variant['product_id'],
                        'product_variant_id' => $variant['variant_id'],
                        'product_name' => $variant['product_name'],
                        'variant_name' => $variant['variant_name'],
                        'sku' => $variant['sku'],
                        'unit_price_minor' => $variant['price_minor'],
                        'quantity' => $qty,
                        'line_total_minor' => $lineTotal,
                        'currency_code' => 'DZD',
                    ];
                }

                $createdAt = now()->utc()->subDays(random_int(0, 90))->subMinutes(random_int(0, 1440))->toDateTimeString();
                $ulid = (string) Str::ulid();
                $batchUlids[] = $ulid;

                $orderRows[] = [
                    'ulid' => $ulid,
                    'organization_id' => $orgId,
                    'store_id' => $store['id'],
                    'customer_id' => $customer['id'],
                    'reference' => sprintf('ORD-%s-%06d', $runTag, $i),
                    'source' => $sources[array_rand($sources)],
                    'external_reference' => null,
                    'status' => $lifecycle['status'],
                    'confirmation_status' => $lifecycle['confirmation_status'],
                    'fulfillment_status' => $lifecycle['fulfillment_status'],
                    'delivery_status' => $lifecycle['delivery_status'],
                    'payment_method' => 'cod',
                    'payment_status' => $lifecycle['payment_status'],
                    'customer_name' => $customer['full_name'],
                    'customer_phone' => $customer['phone'],
                    'customer_email' => $customer['email'],
                    'wilaya_id' => $customer['wilaya_id'],
                    'wilaya_name' => $customer['wilaya_name'],
                    'commune_id' => $customer['commune_id'],
                    'commune_name' => $customer['commune_name'],
                    'delivery_address' => $customer['address_line'],
                    'subtotal_minor' => $subtotalMinor,
                    'discount_minor' => 0,
                    'delivery_fee_minor' => $deliveryFeeMinor,
                    'total_minor' => $subtotalMinor + $deliveryFeeMinor,
                    'currency_code' => 'DZD',
                    'notes' => $i % 5 === 0 ? 'Call before delivery' : null,
                    'metadata' => json_encode(['delivery_type' => $deliveryType], JSON_THROW_ON_ERROR),
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];

                $pendingItemsByUlid[$ulid] = [
                    'created_at' => $createdAt,
                    'lines' => $lines,
                ];

                if ($lifecycle['confirmation_status'] === ConfirmationStatus::Queued->value) {
                    $queuedTaskByUlid[$ulid] = [
                        'organization_id' => $orgId,
                        'pool_type' => $orgId % 2 === 0
                            ? ConfirmationPoolType::SouknetShared->value
                            : ConfirmationPoolType::Merchant->value,
                        'created_at' => $createdAt,
                    ];
                }
            }

            $this->insertInChunks('orders', $orderRows);

            // Resolve inserted order IDs for this batch to insert order_items & confirmation_tasks
            $insertedOrders = DB::table('orders')
                ->whereIn('ulid', $batchUlids)
                ->get(['id', 'ulid']);

            $itemRows = [];
            $taskRows = [];

            foreach ($insertedOrders as $ord) {
                $ulid = (string) $ord->ulid;
                $orderId = (int) $ord->id;
                $bundle = $pendingItemsByUlid[$ulid];

                foreach ($bundle['lines'] as $line) {
                    $itemRows[] = [
                        ...$line,
                        'order_id' => $orderId,
                        'created_at' => $bundle['created_at'],
                        'updated_at' => $bundle['created_at'],
                    ];
                }

                if (isset($queuedTaskByUlid[$ulid])) {
                    $t = $queuedTaskByUlid[$ulid];
                    $taskRows[] = [
                        'ulid' => (string) Str::ulid(),
                        'organization_id' => $t['organization_id'],
                        'order_id' => $orderId,
                        'pool_type' => $t['pool_type'],
                        'status' => ConfirmationStatus::Queued->value,
                        'priority' => 0,
                        'attempt_count' => 0,
                        'max_attempts' => 3,
                        'next_eligible_at' => $t['created_at'],
                        'created_at' => $t['created_at'],
                        'updated_at' => $t['created_at'],
                    ];
                }
            }

            $this->insertInChunks('order_items', $itemRows);
            $this->insertInChunks('confirmation_tasks', $taskRows);

            $this->command?->info("  -> Seeded {$limit} / {$totalOrders} orders...");
        }
    }

    // =========================================================================
    // Helper Methods
    // =========================================================================

    /**
     * Returns a coherent set of statuses across all 5 operational lifecycles.
     *
     * @return array{status: string, confirmation_status: string, fulfillment_status: string, delivery_status: string, payment_status: string}
     */
    private function randomOrderLifecycle(): array
    {
        $roll = random_int(1, 100);

        return match (true) {
            // 20% Pending Confirmation (queued for confirmateurs)
            $roll <= 20 => [
                'status' => OrderStatus::Pending->value,
                'confirmation_status' => ConfirmationStatus::Queued->value,
                'fulfillment_status' => FulfillmentStatus::Pending->value,
                'delivery_status' => DeliveryStatus::Unassigned->value,
                'payment_status' => PaymentStatus::Unpaid->value,
            ],
            // 15% Confirmed & Preparing
            $roll <= 35 => [
                'status' => OrderStatus::Accepted->value,
                'confirmation_status' => ConfirmationStatus::Confirmed->value,
                'fulfillment_status' => FulfillmentStatus::Preparing->value,
                'delivery_status' => DeliveryStatus::Unassigned->value,
                'payment_status' => PaymentStatus::Unpaid->value,
            ],
            // 20% Dispatched / In Transit / Out for Delivery
            $roll <= 55 => [
                'status' => OrderStatus::Accepted->value,
                'confirmation_status' => ConfirmationStatus::Confirmed->value,
                'fulfillment_status' => FulfillmentStatus::Fulfilled->value,
                'delivery_status' => $roll <= 45
                    ? DeliveryStatus::InTransit->value
                    : DeliveryStatus::OutForDelivery->value,
                'payment_status' => PaymentStatus::Unpaid->value,
            ],
            // 30% Delivered & Paid (Completed)
            $roll <= 85 => [
                'status' => OrderStatus::Completed->value,
                'confirmation_status' => ConfirmationStatus::Confirmed->value,
                'fulfillment_status' => FulfillmentStatus::Fulfilled->value,
                'delivery_status' => DeliveryStatus::Delivered->value,
                'payment_status' => PaymentStatus::Paid->value,
            ],
            // 5% Delivery Exception (Failed / Returning)
            $roll <= 90 => [
                'status' => OrderStatus::Accepted->value,
                'confirmation_status' => ConfirmationStatus::Confirmed->value,
                'fulfillment_status' => FulfillmentStatus::Fulfilled->value,
                'delivery_status' => $roll <= 88
                    ? DeliveryStatus::DeliveryFailed->value
                    : DeliveryStatus::Returning->value,
                'payment_status' => PaymentStatus::Unpaid->value,
            ],
            // 10% Cancelled
            default => [
                'status' => OrderStatus::Cancelled->value,
                'confirmation_status' => ConfirmationStatus::Rejected->value,
                'fulfillment_status' => FulfillmentStatus::Cancelled->value,
                'delivery_status' => DeliveryStatus::Cancelled->value,
                'payment_status' => PaymentStatus::Unpaid->value,
            ],
        };
    }

    /**
     * @return array{id: int, code: string, name_fr: string}
     */
    private function randomWilaya(): array
    {
        return $this->wilayas[array_rand($this->wilayas)];
    }

    /**
     * @return array{id: int, name_fr: string}|null
     */
    private function randomCommune(int $wilayaId): ?array
    {
        $list = $this->communesByWilaya[$wilayaId] ?? [];

        return $list !== [] ? $list[array_rand($list)] : null;
    }

    private function randomAlgerianPhone(): string
    {
        $prefixes = ['055', '056', '066', '067', '077', '079'];

        return $prefixes[array_rand($prefixes)].str_pad((string) random_int(0, 9999999), 7, '0', STR_PAD_LEFT);
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     */
    private function insertInChunks(string $table, array $rows): void
    {
        if ($rows === []) {
            return;
        }

        foreach (array_chunk($rows, self::INSERT_CHUNK_SIZE) as $chunk) {
            DB::table($table)->insert($chunk);
        }
    }
}
