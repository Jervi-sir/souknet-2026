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
        Schema::create('inventory_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('product_variant_id')->constrained('product_variants')->restrictOnDelete();
            $table->integer('physical_qty')->default(0);
            $table->integer('reserved_qty')->default(0);
            $table->integer('damaged_qty')->default(0);
            $table->timestampsTz();

            $table->unique(['organization_id', 'product_variant_id']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_quantities_non_negative CHECK (physical_qty >= 0 AND reserved_qty >= 0 AND damaged_qty >= 0)'
            );
        }

        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('store_id')->nullable()->constrained('stores')->restrictOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->restrictOnDelete();
            $table->string('reference', 40);
            $table->string('source', 32)->default('manual');
            $table->string('external_reference', 120)->nullable();

            // Separated authoritative lifecycles (FR-10, CBR-06)
            $table->string('status', 32)->default('pending');
            $table->string('confirmation_status', 32)->default('not_required');
            $table->string('fulfillment_status', 32)->default('pending');
            $table->string('delivery_status', 32)->default('unassigned');
            $table->string('payment_method', 32)->default('cod');
            $table->string('payment_status', 32)->default('unpaid');

            // Immutable customer & address snapshots (BR-14)
            $table->string('customer_name');
            $table->string('customer_phone', 32);
            $table->string('customer_email')->nullable();
            $table->foreignId('wilaya_id')->nullable()->constrained('wilayas')->nullOnDelete();
            $table->string('wilaya_name')->nullable();
            $table->foreignId('commune_id')->nullable()->constrained('communes')->nullOnDelete();
            $table->string('commune_name')->nullable();
            $table->text('delivery_address')->nullable();

            // Exact integer minor units (TD-02, BR-26)
            $table->bigInteger('subtotal_minor')->default(0);
            $table->bigInteger('discount_minor')->default(0);
            $table->bigInteger('delivery_fee_minor')->default(0);
            $table->bigInteger('total_minor')->default(0);
            $table->char('currency_code', 3)->default('DZD');

            $table->text('notes')->nullable();
            $table->jsonb('metadata')->default('{}');
            $table->timestampsTz();

            $table->unique(['organization_id', 'reference']);
            $table->index(['organization_id', 'status', 'created_at']);
            $table->index(['organization_id', 'confirmation_status']);
            $table->index(['organization_id', 'fulfillment_status']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX orders_org_source_external_ref_unique ON orders (organization_id, source, external_reference) WHERE external_reference IS NOT NULL'
            );
            DB::statement(
                'ALTER TABLE orders ADD CONSTRAINT orders_amounts_non_negative CHECK (subtotal_minor >= 0 AND discount_minor >= 0 AND delivery_fee_minor >= 0 AND total_minor >= 0)'
            );
        }

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();

            // Immutable product/pricing snapshots (BR-14)
            $table->string('product_name');
            $table->string('variant_name');
            $table->string('sku', 80)->nullable();
            $table->bigInteger('unit_price_minor');
            $table->unsignedInteger('quantity');
            $table->bigInteger('line_total_minor');
            $table->char('currency_code', 3)->default('DZD');
            $table->timestampsTz();

            $table->index(['organization_id', 'order_id']);
        });

        Schema::create('stock_reservations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('inventory_item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->string('status', 32)->default('active');
            $table->timestampTz('expires_at')->nullable();
            $table->timestampsTz();

            $table->index(['organization_id', 'order_id', 'status']);
            $table->index(['status', 'expires_at']);
        });

        Schema::create('stock_movements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('inventory_item_id')->constrained('inventory_items')->restrictOnDelete();
            $table->string('type', 40);
            $table->integer('quantity_delta');
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reference_type')->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->text('notes')->nullable();
            $table->timestampTz('created_at')->useCurrent()->index();

            $table->index(['organization_id', 'inventory_item_id', 'created_at']);
        });

        Schema::create('order_timeline_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('event_type', 80);
            $table->string('summary');
            $table->jsonb('metadata')->default('{}');
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['order_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_timeline_events');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('stock_reservations');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('inventory_items');
    }
};
