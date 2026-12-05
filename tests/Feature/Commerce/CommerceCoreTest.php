<?php

declare(strict_types=1);

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Customers\Models\Customer;
use App\Domains\Inventory\Actions\InspectReturnedStockAction;
use App\Domains\Inventory\Enums\StockReservationStatus;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Models\StockReservation;
use App\Domains\Orders\Actions\CancelOrderAction;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Actions\UpdateFulfillmentStatusAction;
use App\Domains\Orders\Enums\FulfillmentStatus;
use App\Domains\Orders\Enums\OrderStatus;
use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Stores\Models\Store;
use App\Models\User;

test('order creation computes totals server-side, preserves immutable snapshots, and deduplicates customers by normalized phone', function () {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atlas Dz']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Leather Wallet',
        'sku' => 'WL-100',
        'price_minor' => 250000, // 2,500 DZD
        'initial_stock' => 10,
    ], $owner);

    $variant = $product->variants->firstOrFail();

    $createOrder = app(CreateOrderAction::class);

    $order1 = $createOrder->execute($org, [
        'customer_name' => 'Karim Benali',
        'customer_phone' => '0550 12 34 56',
        'delivery_fee_minor' => 60000, // 600 DZD
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 2],
        ],
    ], $owner);

    expect($order1->subtotal_minor)->toBe(500000)
        ->and($order1->total_minor)->toBe(560000)
        ->and($order1->status)->toBe(OrderStatus::Accepted)
        ->and($order1->items)->toHaveCount(1)
        ->and($order1->timelineEvents)->toHaveCount(1);

    // Mutate product name/price and customer name after order creation
    $product->update(['name' => 'Renamed Wallet']);
    $variant->update(['price_minor' => 999900]);
    Customer::query()->whereKey($order1->customer_id)->update(['full_name' => 'Karim Updated']);

    // Historical order snapshot must remain immutable (BR-14)
    $order1->refresh()->load('items');
    expect($order1->customer_name)->toBe('Karim Benali')
        ->and($order1->items->firstOrFail()->product_name)->toBe('Leather Wallet')
        ->and($order1->items->firstOrFail()->unit_price_minor)->toBe(250000);

    // Second order with +213 format matches the same customer (UD-05)
    $order2 = $createOrder->execute($org, [
        'customer_name' => 'Karim B.',
        'customer_phone' => '+213550123456',
        'items' => [
            ['product_variant_id' => $variant->id, 'quantity' => 1],
        ],
    ], $owner);

    expect($order2->customer_id)->toBe($order1->customer_id)
        ->and(Customer::query()->where('organization_id', $org->id)->count())->toBe(1);
});

test('inventory prevents overselling, releases reservation on cancel, consumes on dispatch, and separates damaged returns', function () {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Stock Corp']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Smart Watch',
        'price_minor' => 450000,
        'initial_stock' => 5,
    ], $owner);

    $variant = $product->variants->firstOrFail();
    $inventory = InventoryItem::query()->where('product_variant_id', $variant->id)->firstOrFail();

    $createOrder = app(CreateOrderAction::class);

    // Reserve 3 of 5 units on order creation
    $order = $createOrder->execute($org, [
        'customer_name' => 'Yasmine',
        'customer_phone' => '0661001122',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 3]],
    ], $owner);

    $inventory->refresh();
    expect($inventory->physical_qty)->toBe(5)
        ->and($inventory->reserved_qty)->toBe(3)
        ->and($inventory->availableQty())->toBe(2);

    // Attempting to reserve 3 more must fail (BR-10)
    expect(fn () => $createOrder->execute($org, [
        'customer_name' => 'Amine',
        'customer_phone' => '0770998877',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 3]],
    ], $owner))->toThrow(InsufficientStockException::class);

    // Cancelling releases the reservation (BR-11)
    app(CancelOrderAction::class)->execute($order, 'Customer changed mind', $owner);

    $inventory->refresh();
    expect($inventory->physical_qty)->toBe(5)
        ->and($inventory->reserved_qty)->toBe(0)
        ->and($inventory->availableQty())->toBe(5)
        ->and(StockReservation::query()->where('order_id', $order->id)->firstOrFail()->status)->toBe(StockReservationStatus::Released);

    // New order dispatched consumes both physical and reserved stock (BR-11)
    $orderToShip = $createOrder->execute($org, [
        'customer_name' => 'Nabil',
        'customer_phone' => '0551223344',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 2]],
    ], $owner);

    app(UpdateFulfillmentStatusAction::class)->execute($orderToShip, FulfillmentStatus::Fulfilled, $owner);

    $inventory->refresh();
    expect($inventory->physical_qty)->toBe(3)
        ->and($inventory->reserved_qty)->toBe(0)
        ->and(StockReservation::query()->where('order_id', $orderToShip->id)->firstOrFail()->status)->toBe(StockReservationStatus::Consumed);

    // Return inspection restores only sellable qty and segregates damaged qty (BR-12)
    app(InspectReturnedStockAction::class)->execute($inventory, sellableQty: 1, damagedQty: 1, actor: $owner);

    $inventory->refresh();
    expect($inventory->physical_qty)->toBe(4)
        ->and($inventory->damaged_qty)->toBe(1);
});

test('external order import is idempotent and does not double-reserve stock', function () {
    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Import Shop']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Sneakers',
        'price_minor' => 600000,
        'initial_stock' => 5,
    ], $owner);

    $variant = $product->variants->firstOrFail();
    $createOrder = app(CreateOrderAction::class);

    $payload = [
        'source' => 'api',
        'external_reference' => 'EXT-ORDER-999',
        'customer_name' => 'Salim',
        'customer_phone' => '0555112233',
        'items' => [['product_variant_id' => $variant->id, 'quantity' => 2]],
    ];

    $first = $createOrder->execute($org, $payload, $owner);
    $second = $createOrder->execute($org, $payload, $owner);

    $inventory = InventoryItem::query()->where('product_variant_id', $variant->id)->firstOrFail();

    expect($second->id)->toBe($first->id)
        ->and($inventory->reserved_qty)->toBe(2);
});

test('tenant isolation prevents cross-organization access and foreign-key references across commerce endpoints', function () {
    $ownerA = User::factory()->create();
    $ownerB = User::factory()->create();

    $createOrg = app(CreateOrganizationAction::class);
    $orgA = $createOrg->execute($ownerA, ['name' => 'Tenant A']);
    $orgB = $createOrg->execute($ownerB, ['name' => 'Tenant B']);

    $storeA = Store::factory()->create(['organization_id' => $orgA->id]);
    $productA = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Secret Product A',
        'price_minor' => 150000,
        'initial_stock' => 10,
    ], $ownerA);
    $variantA = $productA->variants->firstOrFail();
    $inventoryA = InventoryItem::query()->where('product_variant_id', $variantA->id)->firstOrFail();

    $orderA = app(CreateOrderAction::class)->execute($orgA, [
        'store_id' => $storeA->id,
        'customer_name' => 'Client A',
        'customer_phone' => '0550000001',
        'items' => [['product_variant_id' => $variantA->id, 'quantity' => 1]],
    ], $ownerA);

    // Org B cannot view Org A's order, toggle Org A's store, adjust Org A's inventory, or update Org A's product
    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->get(route('dashboard.orders.show', $orderA))
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->patch(route('dashboard.stores.toggle-status', $storeA))
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->post(route('dashboard.inventory.adjust', $inventoryA), ['quantity_delta' => 5])
        ->assertNotFound();

    // Org B cannot create an order referencing Org A's product variant
    $this->actingAs($ownerB)
        ->withSession([TenantContext::SESSION_KEY => $orgB->id])
        ->post(route('dashboard.orders.store'), [
            'customer_name' => 'Attacker',
            'customer_phone' => '0550999999',
            'items' => [['product_variant_id' => $variantA->id, 'quantity' => 1]],
        ])
        ->assertSessionHasErrors('items');
});
