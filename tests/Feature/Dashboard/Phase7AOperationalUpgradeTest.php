<?php

declare(strict_types=1);

use App\Domains\Agents\Enums\AgentAvailability;
use App\Domains\Agents\Enums\AgentScope;
use App\Domains\Agents\Models\Agent;
use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Enums\ConfirmationMode;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationAssignment;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Enums\StoreStatus;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(CatalogSeeder::class);
});

it('restricts store-scoped merchant agents to their assigned stores during confirmation dispatch', function (): void {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Multi-Store Corp']);
    $org->update([
        'settings' => [
            'confirmation' => [
                'mode' => ConfirmationMode::Merchant->value,
                'max_attempts' => 3,
                'expiration_minutes' => 60,
            ],
        ],
    ]);

    $storeA = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Algiers Boutique',
        'slug' => 'algiers-boutique',
        'subdomain' => 'algiers-boutique',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $storeB = Store::query()->create([
        'ulid' => (string) Str::ulid(),
        'organization_id' => $org->id,
        'name' => 'Oran Outlet',
        'slug' => 'oran-outlet',
        'subdomain' => 'oran-outlet',
        'status' => StoreStatus::Active,
        'is_published' => true,
    ]);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Jacket',
        'price_minor' => 500000,
        'initial_stock' => 10,
    ]);
    $variant = $product->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    // Create order for Store B first, then Store A
    $orderB = app(CreateOrderAction::class)->execute($org, [
        'store_id' => $storeB->id,
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Store B Buyer',
        'customer_phone' => '0550111222',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    $orderA = app(CreateOrderAction::class)->execute($org, [
        'store_id' => $storeA->id,
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Store A Buyer',
        'customer_phone' => '0550333444',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    // Agent 1 is restricted to Store A only
    $agentUserA = User::factory()->create();
    $agentA = Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $agentUserA->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => ['confirmation'],
        'scoped_store_ids' => [$storeA->id],
        'is_active' => true,
        'availability' => AgentAvailability::Available,
        'max_active_assignments' => 5,
    ]);

    $assigned = app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);

    expect($assigned)->toBe(1);

    $assignment = ConfirmationAssignment::query()->where('agent_id', $agentA->id)->with('task')->firstOrFail();
    expect($assignment->task?->order_id)->toBe($orderA->id);

    // An unrestricted org agent picks up Store B's remaining queued task
    $agentUserAll = User::factory()->create();
    $agentAll = Agent::query()->create([
        'ulid' => (string) Str::ulid(),
        'user_id' => $agentUserAll->id,
        'organization_id' => $org->id,
        'scope' => AgentScope::Organization,
        'departments' => ['confirmation'],
        'scoped_store_ids' => null,
        'is_active' => true,
        'availability' => AgentAvailability::Available,
        'max_active_assignments' => 5,
    ]);

    $assignedSecond = app(AssignPendingConfirmationTasksAction::class)->execute(ConfirmationPoolType::Merchant, $org->id);

    expect($assignedSecond)->toBe(1);
    $assignmentB = ConfirmationAssignment::query()->where('agent_id', $agentAll->id)->with('task')->firstOrFail();
    expect($assignmentB->task?->order_id)->toBe($orderB->id);
});

it('sends operational notifications on new COD orders and supports marking read with user isolation', function (): void {
    $owner = User::factory()->create();
    $otherUser = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Alert Shop']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Perfume',
        'price_minor' => 300000,
        'initial_stock' => 5,
    ]);
    $variant = $product->variants()->firstOrFail();
    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    app(CreateOrderAction::class)->execute($org, [
        'source' => OrderSource::Marketplace->value,
        'customer_name' => 'Samir Haddad',
        'customer_phone' => '0661223344',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 1]],
    ]);

    expect($owner->unreadNotifications()->count())->toBe(1);
    $notification = $owner->unreadNotifications()->firstOrFail();

    // Another user cannot mark owner's notification as read
    $this->actingAs($otherUser)
        ->post("/notifications/{$notification->id}/read")
        ->assertNotFound();

    // Owner marks it read cleanly
    $this->actingAs($owner)
        ->post("/notifications/{$notification->id}/read")
        ->assertRedirect();

    expect($owner->unreadNotifications()->count())->toBe(0);
});

it('renders tenant-isolated live analytics on the merchant dashboard', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Analytics Alpha']);
    $productA = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Alpha Bag',
        'price_minor' => 450000,
        'initial_stock' => 10,
    ]);

    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Analytics Beta']);
    $productB = app(CreateProductAction::class)->execute($orgB, [
        'name' => 'Beta Shoe',
        'price_minor' => 900000,
        'initial_stock' => 10,
    ]);

    $wilaya = Wilaya::query()->where('code', '16')->firstOrFail();

    app(CreateOrderAction::class)->execute($orgA, [
        'source' => OrderSource::Marketplace->value,
        'customer_name' => 'Alpha Buyer',
        'customer_phone' => '0550778899',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $productA->variants()->firstOrFail()->id, 'quantity' => 2]],
    ]);

    app(CreateOrderAction::class)->execute($orgB, [
        'source' => OrderSource::Storefront->value,
        'customer_name' => 'Beta Buyer',
        'customer_phone' => '0770889900',
        'wilaya_id' => $wilaya->id,
        'items' => [['product_variant_id' => $productB->variants()->firstOrFail()->id, 'quantity' => 1]],
    ]);

    $this->actingAs($ownerA)
        ->withSession(['current_organization_id' => $orgA->id])
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('analytics.orders.total', 1)
            ->where('analytics.finance.gross_cod_minor', 900000)
            ->where('analytics.channels.0.source', 'marketplace')
            ->where('notifications.unread_count', 1)
        );
});
