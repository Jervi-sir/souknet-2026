<?php

declare(strict_types=1);

use App\Domains\Catalogs\Models\BusinessCategory;
use App\Domains\Catalogs\Models\Commune;
use App\Domains\Catalogs\Models\Country;
use App\Domains\Catalogs\Models\Currency;
use App\Domains\Catalogs\Models\Wilaya;
use Database\Seeders\CatalogSeeder;

test('catalog seeder populates algeria, dzd, all 58 wilayas, communes, and categories idempotently', function () {
    $this->seed(CatalogSeeder::class);
    $this->seed(CatalogSeeder::class);

    expect(Country::query()->where('iso2', 'DZ')->exists())->toBeTrue()
        ->and(Currency::query()->where('code', 'DZD')->exists())->toBeTrue()
        ->and(Wilaya::query()->count())->toBe(58)
        ->and(Commune::query()->count())->toBeGreaterThan(0)
        ->and(BusinessCategory::query()->count())->toBeGreaterThan(0);
});
