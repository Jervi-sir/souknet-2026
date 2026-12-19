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
            $table->unsignedSmallInteger('founded_year')->nullable()->after('address_line');
            $table->string('team_size', 24)->nullable()->after('founded_year');
            $table->string('business_type', 32)->nullable()->after('team_size');
            $table->boolean('show_track_record')->default(false)->after('is_published');
        });
    }

    public function down(): void
    {
        Schema::table('business_profiles', static function (Blueprint $table): void {
            $table->dropColumn([
                'founded_year',
                'team_size',
                'business_type',
                'show_track_record',
            ]);
        });
    }
};
