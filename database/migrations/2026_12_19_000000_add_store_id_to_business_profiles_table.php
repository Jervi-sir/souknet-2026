<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('business_profiles', static function (Blueprint $table): void {
            $table->dropUnique(['organization_id']);
            $table->index('organization_id');
            $table->foreignId('store_id')
                ->nullable()
                ->after('organization_id')
                ->unique()
                ->constrained('stores')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('business_profiles', static function (Blueprint $table): void {
            $table->dropConstrainedForeignId('store_id');
            $table->dropIndex(['organization_id']);
            $table->unique('organization_id');
        });
    }
};
