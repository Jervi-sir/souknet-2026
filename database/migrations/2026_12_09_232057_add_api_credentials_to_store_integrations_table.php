<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_integrations', function (Blueprint $table): void {
            $table->text('api_key')->nullable()->after('webhook_secret');
            $table->text('api_secret')->nullable()->after('api_key');
        });
    }

    public function down(): void
    {
        Schema::table('store_integrations', function (Blueprint $table): void {
            $table->dropColumn(['api_key', 'api_secret']);
        });
    }
};
