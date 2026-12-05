<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->string('subdomain')->unique();
            $table->string('status', 32)->default('active');
            $table->boolean('is_published')->default(false);
            $table->jsonb('settings')->default('{}');
            $table->timestampsTz();

            $table->unique(['organization_id', 'slug']);
            $table->index(['organization_id', 'status']);
        });

        Schema::create('products', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->string('name');
            $table->string('slug');
            $table->text('description')->nullable();
            $table->string('status', 32)->default('active');
            $table->boolean('is_marketplace_published')->default(false);
            $table->boolean('track_inventory')->default(true);
            $table->boolean('allow_overselling')->default(false);
            $table->jsonb('metadata')->default('{}');
            $table->timestampsTz();

            $table->unique(['organization_id', 'slug']);
            $table->index(['organization_id', 'status']);
        });

        Schema::create('product_variants', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->string('sku', 80)->nullable();
            $table->string('name');
            $table->boolean('is_default')->default(false);
            $table->bigInteger('price_minor');
            $table->bigInteger('compare_at_price_minor')->nullable();
            $table->char('currency_code', 3)->default('DZD');
            $table->jsonb('options')->default('{}');
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();

            $table->index(['organization_id', 'product_id']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX product_variants_org_sku_unique ON product_variants (organization_id, sku) WHERE sku IS NOT NULL'
            );
            DB::statement(
                'ALTER TABLE product_variants ADD CONSTRAINT product_variants_price_non_negative CHECK (price_minor >= 0)'
            );
        }

        Schema::create('store_product_publications', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('store_id')->constrained('stores')->restrictOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->boolean('is_published')->default(true);
            $table->bigInteger('price_override_minor')->nullable();
            $table->timestampsTz();

            $table->unique(['store_id', 'product_id']);
            $table->index(['organization_id', 'store_id', 'is_published']);
        });

        Schema::create('customers', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->string('full_name');
            $table->string('phone', 32);
            $table->string('normalized_phone', 32);
            $table->string('email')->nullable();
            $table->foreignId('wilaya_id')->nullable()->constrained('wilayas')->nullOnDelete();
            $table->foreignId('commune_id')->nullable()->constrained('communes')->nullOnDelete();
            $table->text('address_line')->nullable();
            $table->text('notes')->nullable();
            $table->jsonb('tags')->default('[]');
            $table->timestampsTz();

            $table->unique(['organization_id', 'normalized_phone']);
            $table->index(['organization_id', 'full_name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
        Schema::dropIfExists('store_product_publications');
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('products');
        Schema::dropIfExists('stores');
    }
};
