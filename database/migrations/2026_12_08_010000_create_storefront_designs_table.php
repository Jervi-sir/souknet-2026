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
        Schema::create('storefront_designs', static function (Blueprint $table): void {
            $table->id();
            $table->ulid('ulid')->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('store_id')->constrained('stores')->restrictOnDelete();
            $table->string('name', 140);
            $table->string('slug', 120);
            $table->boolean('is_active')->default(false);
            $table->string('theme_preset', 32)->default('editorial');
            $table->string('primary_color', 16)->default('#365C48');
            $table->jsonb('sections');
            $table->unsignedBigInteger('views_count')->default(0);
            $table->unsignedBigInteger('orders_count')->default(0);
            $table->timestamps();

            $table->unique(['store_id', 'slug']);
            $table->index(['organization_id', 'store_id']);
        });

        // Guarantee at most one active storefront design per store at the database level.
        DB::statement('CREATE UNIQUE INDEX storefront_designs_one_active_per_store ON storefront_designs (store_id) WHERE is_active = true');
    }

    public function down(): void
    {
        Schema::dropIfExists('storefront_designs');
    }
};
