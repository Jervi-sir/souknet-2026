<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stores', function (Blueprint $table): void {
            $table->string('logo_path')->nullable()->after('subdomain');
            $table->text('description')->nullable()->after('logo_path');
            $table->string('support_phone', 32)->nullable()->after('description');
        });
    }

    public function down(): void
    {
        Schema::table('stores', function (Blueprint $table): void {
            $table->dropColumn(['logo_path', 'description', 'support_phone']);
        });
    }
};
