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
        Schema::table('products', function (Blueprint $table): void {
            $table->foreignId('category_id')
                ->nullable()
                ->after('organization_id')
                ->constrained('business_categories')
                ->nullOnDelete();
            $table->unsignedInteger('weight_grams')
                ->nullable()
                ->after('allow_overselling');
        });

        Schema::table('product_variants', function (Blueprint $table): void {
            $table->bigInteger('cost_price_minor')
                ->nullable()
                ->after('compare_at_price_minor');
            $table->unsignedInteger('weight_grams')
                ->nullable()
                ->after('currency_code');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'ALTER TABLE product_variants ADD CONSTRAINT product_variants_cost_price_non_negative CHECK (cost_price_minor IS NULL OR cost_price_minor >= 0)'
            );
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE product_variants DROP CONSTRAINT IF EXISTS product_variants_cost_price_non_negative');
        }

        Schema::table('product_variants', function (Blueprint $table): void {
            $table->dropColumn(['cost_price_minor', 'weight_grams']);
        });

        Schema::table('products', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('category_id');
            $table->dropColumn('weight_grams');
        });
    }
};
