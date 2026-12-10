<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_integrations', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->cascadeOnDelete();
            $table->foreignId('store_id')->constrained('stores')->cascadeOnDelete();
            $table->string('platform', 40);
            $table->string('name', 120);
            $table->string('external_store_url', 255)->nullable();
            $table->text('webhook_secret');
            $table->foreignId('default_product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->boolean('auto_enqueue_confirmation')->default(true);
            $table->unsignedInteger('orders_imported_count')->default(0);
            $table->timestampTz('last_synced_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestampsTz();

            $table->index(['organization_id', 'store_id']);
            $table->index(['organization_id', 'platform']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_integrations');
    }
};
