<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('landing_pages', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('store_id')->nullable()->constrained('stores')->restrictOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->string('slug', 120)->unique();
            $table->string('title', 160);
            $table->string('headline', 200);
            $table->text('subheadline')->nullable();
            $table->jsonb('benefits')->default('[]');
            $table->bigInteger('promo_price_minor')->nullable();
            $table->jsonb('utm_config')->default('{}');
            $table->jsonb('pixel_config')->default('{}');
            $table->boolean('is_published')->default(false);
            $table->timestampsTz();

            $table->index(['organization_id', 'is_published']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('landing_pages');
    }
};
