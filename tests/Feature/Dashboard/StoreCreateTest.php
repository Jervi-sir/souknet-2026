<?php

declare(strict_types=1);

use App\Domains\Organizations\Actions\CreateOrganizationAction;
use App\Domains\Stores\Models\Store;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('renders the dedicated create store page, saves logo and details, and redirects directly to the store dashboard', function (): void {
    Storage::fake('public');

    $owner = User::factory()->create();
    $org = app(CreateOrganizationAction::class)->execute($owner, ['name' => 'Atlas Group']);

    $this->actingAs($owner)
        ->get('/dashboard/stores/create')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard/stores/create')
        );

    $logo = UploadedFile::fake()->image('store-logo.png', 300, 300);

    $this->actingAs($owner)
        ->post('/dashboard/stores', [
            'name' => 'Atlas Flagship',
            'subdomain' => 'atlas-flagship',
            'description' => 'Official Algiers boutique for leather goods.',
            'support_phone' => '0550123456',
            'is_published' => true,
            'logo' => $logo,
        ])
        ->assertRedirect('/dashboard');

    $store = Store::query()
        ->where('organization_id', $org->id)
        ->where('subdomain', 'atlas-flagship')
        ->firstOrFail();

    expect($store->name)->toBe('Atlas Flagship')
        ->and($store->description)->toBe('Official Algiers boutique for leather goods.')
        ->and($store->support_phone)->toBe('0550123456')
        ->and($store->is_published)->toBeTrue()
        ->and($store->logo_path)->not->toBeNull();

    Storage::disk('public')->assertExists((string) $store->logo_path);

    // Newly created store is immediately selected as the active store in Store View Dashboard
    $this->actingAs($owner)
        ->get('/dashboard')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('tenancy.currentStore.ulid', $store->ulid)
            ->where('tenancy.currentStore.name', 'Atlas Flagship')
        );
});
