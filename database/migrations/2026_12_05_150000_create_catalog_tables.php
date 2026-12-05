<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('countries', function (Blueprint $table): void {
            $table->id();
            $table->char('iso2', 2)->unique();
            $table->char('iso3', 3)->unique();
            $table->string('name_en');
            $table->string('name_fr');
            $table->string('name_ar');
            $table->string('phone_code', 10);
            $table->boolean('is_active')->default(true)->index();
            $table->timestampsTz();
        });

        Schema::create('currencies', function (Blueprint $table): void {
            $table->id();
            $table->char('code', 3)->unique();
            $table->string('name_en');
            $table->string('name_fr');
            $table->string('name_ar');
            $table->string('symbol', 12);
            $table->unsignedTinyInteger('minor_units')->default(2);
            $table->boolean('is_active')->default(true)->index();
            $table->timestampsTz();
        });

        Schema::create('wilayas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('country_id')->constrained('countries')->restrictOnDelete();
            $table->string('code', 4);
            $table->string('name_en');
            $table->string('name_fr');
            $table->string('name_ar');
            $table->boolean('is_active')->default(true)->index();
            $table->timestampsTz();

            $table->unique(['country_id', 'code']);
        });

        Schema::create('communes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('wilaya_id')->constrained('wilayas')->restrictOnDelete();
            $table->string('code', 10)->nullable();
            $table->string('name_en');
            $table->string('name_fr');
            $table->string('name_ar');
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();

            $table->index(['wilaya_id', 'is_active']);
            $table->unique(['wilaya_id', 'name_fr']);
        });

        Schema::create('business_categories', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name_en');
            $table->string('name_fr');
            $table->string('name_ar');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->timestampsTz();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_categories');
        Schema::dropIfExists('communes');
        Schema::dropIfExists('wilayas');
        Schema::dropIfExists('currencies');
        Schema::dropIfExists('countries');
    }
};
