<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('business_profiles', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->unique()->constrained('organizations')->restrictOnDelete();
            $table->foreignId('business_category_id')->nullable()->constrained('business_categories')->nullOnDelete();
            $table->foreignId('wilaya_id')->nullable()->constrained('wilayas')->nullOnDelete();
            $table->foreignId('commune_id')->nullable()->constrained('communes')->nullOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('tagline', 180)->nullable();
            $table->text('description')->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('email')->nullable();
            $table->string('website_url')->nullable();
            $table->text('address_line')->nullable();
            $table->jsonb('opening_hours')->default('{}');
            $table->jsonb('social_links')->default('{}');
            $table->boolean('is_published')->default(false);
            $table->string('verification_status', 24)->default('unverified'); // unverified | pending | verified
            $table->timestampTz('verified_at')->nullable();
            $table->timestampsTz();

            $table->index(['is_published', 'business_category_id', 'wilaya_id'], 'business_profiles_directory_filter_idx');
            $table->index(['is_published', 'verification_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('business_profiles');
    }
};
