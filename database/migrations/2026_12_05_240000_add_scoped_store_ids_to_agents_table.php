<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('agents', static function (Blueprint $table): void {
            $table->jsonb('scoped_store_ids')->nullable()->after('departments');
        });
    }

    public function down(): void
    {
        Schema::table('agents', static function (Blueprint $table): void {
            $table->dropColumn('scoped_store_ids');
        });
    }
};
