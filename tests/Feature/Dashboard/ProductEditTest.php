<?php

declare(strict_types=1);

use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Products\Actions\CreateProductAction;
use App\Domains\Products\Enums\ProductStatus;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('renders the product edit page and updates details, image, and flags', function (): void {
    Storage::fake('public');

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atlas Goods']);

    $product = app(CreateProductAction::class)->execute($org, [
        'name' => 'Wool Rug',
        'description' => 'Handwoven rug',
        'sku' => 'RUG-001',
        'price_minor' => 850000,
        'initial_stock' => 12,
    ]);

    $this->actingAs($owner)
        ->get("/dashboard/products/{$product->ulid}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/products/edit')
            ->where('product.ulid', $product->ulid)
            ->where('product.name', 'Wool Rug')
            ->where('product.sku', 'RUG-001')
            ->where('product.price_minor', 850000)
            ->where('product.available_qty', 12)
        );

    $image = UploadedFile::fake()->image('rug.jpg', 400, 400);

    // Update using method-spoofed multipart POST (same as Inertia form upload)
    $this->actingAs($owner)
        ->post("/dashboard/products/{$product->ulid}", [
            '_method' => 'PATCH',
            'name' => 'Premium Wool Rug',
            'description' => 'Updated artisan description',
            'sku' => 'RUG-001',
            'price_minor' => 920000,
            'status' => ProductStatus::Draft->value,
            'is_marketplace_published' => true,
            'track_inventory' => true,
            'allow_overselling' => true,
            'image' => $image,
        ])
        ->assertRedirect();

    $product->refresh();
    $variant = $product->variants()->where('is_default', true)->firstOrFail();

    expect($product->name)->toBe('Premium Wool Rug')
        ->and($product->description)->toBe('Updated artisan description')
        ->and($product->status)->toBe(ProductStatus::Draft)
        ->and($product->is_marketplace_published)->toBeTrue()
        ->and($product->allow_overselling)->toBeTrue()
        ->and($product->image_path)->not->toBeNull()
        ->and($variant->price_minor)->toBe(920000)
        ->and($variant->sku)->toBe('RUG-001');

    Storage::disk('public')->assertExists((string) $product->image_path);
    $uploadedPath = (string) $product->image_path;

    // Remove the uploaded image
    $this->actingAs($owner)
        ->patch("/dashboard/products/{$product->ulid}", [
            'name' => 'Premium Wool Rug',
            'price_minor' => 920000,
            'remove_image' => true,
        ])
        ->assertRedirect();

    expect($product->fresh()->image_path)->toBeNull();
    Storage::disk('public')->assertMissing($uploadedPath);
});

it('rejects duplicate SKU from another product in the same organization and enforces tenant isolation', function (): void {
    $ownerA = User::factory()->create();
    $orgA = app(CreateOrganizationAction::class)->execute($ownerA, ['name' => 'Tenant A']);

    $productOne = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Product One',
        'sku' => 'SKU-ONE',
        'price_minor' => 200000,
    ]);

    $productTwo = app(CreateProductAction::class)->execute($orgA, [
        'name' => 'Product Two',
        'sku' => 'SKU-TWO',
        'price_minor' => 300000,
    ]);

    $this->actingAs($ownerA)
        ->patch("/dashboard/products/{$productTwo->ulid}", [
            'name' => 'Product Two',
            'sku' => 'SKU-ONE',
            'price_minor' => 300000,
        ])
        ->assertSessionHasErrors(['sku']);

    $ownerB = User::factory()->create();
    $orgB = app(CreateOrganizationAction::class)->execute($ownerB, ['name' => 'Tenant B']);

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->get("/dashboard/products/{$productOne->ulid}/edit")
        ->assertNotFound();

    $this->actingAs($ownerB)
        ->withSession(['active_organization_id' => $orgB->id])
        ->patch("/dashboard/products/{$productOne->ulid}", [
            'name' => 'Hijacked Product',
            'price_minor' => 100000,
        ])
        ->assertNotFound();
});
