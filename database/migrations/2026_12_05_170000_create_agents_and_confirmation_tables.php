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
        Schema::create('agents', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('organization_id')->nullable()->constrained('organizations')->restrictOnDelete();
            $table->string('scope', 32)->default('organization'); // organization | platform_shared
            $table->jsonb('departments')->default('["confirmation"]');
            $table->boolean('is_active')->default(true);
            $table->string('availability', 24)->default('offline'); // available | busy | offline
            $table->unsignedSmallInteger('max_active_assignments')->default(3);
            $table->timestampsTz();

            $table->index(['scope', 'is_active', 'availability']);
            $table->index(['organization_id', 'is_active', 'availability']);
        });

        Schema::create('confirmation_tasks', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->unique()->constrained('orders')->restrictOnDelete();
            $table->string('pool_type', 32)->default('merchant'); // merchant | souknet_shared
            $table->string('status', 32)->default('queued');
            $table->smallInteger('priority')->default(0);
            $table->unsignedSmallInteger('attempt_count')->default(0);
            $table->unsignedSmallInteger('max_attempts')->default(3);
            $table->timestampTz('next_eligible_at')->useCurrent();
            $table->timestampTz('last_attempt_at')->nullable();
            $table->timestampTz('resolved_at')->nullable();
            $table->timestampsTz();

            $table->index(['pool_type', 'status', 'next_eligible_at', 'organization_id', 'priority'], 'confirmation_tasks_fair_queue_idx');
            $table->index(['organization_id', 'status']);
        });

        Schema::create('confirmation_assignments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('confirmation_task_id')->constrained('confirmation_tasks')->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('agents')->restrictOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('assigned_at');
            $table->timestampTz('expires_at');
            $table->timestampTz('released_at')->nullable();
            $table->string('release_reason', 40)->nullable();
            $table->timestampsTz();

            $table->index(['agent_id', 'released_at']);
            $table->index(['released_at', 'expires_at']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX confirmation_assignments_one_active_per_task_idx ON confirmation_assignments (confirmation_task_id) WHERE released_at IS NULL'
            );
        }

        Schema::create('confirmation_attempts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('confirmation_task_id')->constrained('confirmation_tasks')->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('agents')->restrictOnDelete();
            $table->string('channel', 24)->default('phone');
            $table->string('outcome', 40);
            $table->text('notes')->nullable();
            $table->timestampTz('callback_at')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['confirmation_task_id', 'created_at']);
        });

        Schema::create('fair_queue_cursors', function (Blueprint $table): void {
            $table->string('pool_key', 80)->primary();
            $table->unsignedBigInteger('last_organization_id')->default(0);
            $table->timestampTz('updated_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fair_queue_cursors');
        Schema::dropIfExists('confirmation_attempts');
        Schema::dropIfExists('confirmation_assignments');
        Schema::dropIfExists('confirmation_tasks');
        Schema::dropIfExists('agents');
    }
};
