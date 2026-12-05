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
        Schema::create('delivery_companies', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->string('driver_key', 40);
            $table->string('base_url');
            $table->jsonb('capabilities')->default('[]');
            $table->boolean('is_active')->default(true)->index();
            $table->timestampsTz();
        });

        Schema::create('delivery_accounts', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('delivery_company_id')->constrained('delivery_companies')->restrictOnDelete();
            $table->string('label', 120);
            $table->text('credentials'); // Encrypted at rest via Laravel encrypted:array cast
            $table->boolean('is_active')->default(true);
            $table->boolean('credentials_valid')->default(true);
            $table->unsignedSmallInteger('sync_interval_minutes')->default(15);
            $table->timestampTz('last_synced_at')->nullable();
            $table->timestampTz('next_sync_at')->nullable();
            $table->timestampTz('sync_lock_until')->nullable();
            $table->unsignedSmallInteger('consecutive_failures')->default(0);
            $table->text('last_error')->nullable();
            $table->jsonb('settings')->default('{}');
            $table->timestampsTz();

            $table->index(['organization_id', 'is_active']);
            $table->index(['is_active', 'credentials_valid', 'next_sync_at'], 'delivery_accounts_sync_due_idx');
        });

        Schema::create('shipments', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('delivery_account_id')->constrained('delivery_accounts')->restrictOnDelete();
            $table->string('idempotency_key', 120)->unique();
            $table->string('provider_reference', 120)->nullable();
            $table->string('tracking_number', 120)->nullable();
            $table->string('delivery_method', 24)->default('home'); // home | stop_desk
            $table->string('status', 40)->default('pending_submission');
            $table->string('raw_provider_status', 120)->nullable();
            $table->bigInteger('cod_amount_minor')->default(0);
            $table->bigInteger('delivery_fee_minor')->default(0);
            $table->char('currency_code', 3)->default('DZD');
            $table->string('cod_settlement_status', 32)->default('pending');
            $table->timestampTz('submitted_at')->nullable();
            $table->timestampTz('delivered_at')->nullable();
            $table->timestampTz('last_synced_at')->nullable();
            $table->text('last_error')->nullable();
            $table->jsonb('provider_payload')->nullable();
            $table->timestampsTz();

            $table->index(['delivery_account_id', 'status']);
            $table->index(['delivery_account_id', 'tracking_number']);
            $table->index(['organization_id', 'order_id']);
        });

        Schema::create('shipment_tracking_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('shipment_id')->constrained('shipments')->restrictOnDelete();
            $table->char('provider_event_hash', 64);
            $table->string('provider_event_id', 120)->nullable();
            $table->string('raw_status', 120);
            $table->string('normalized_status', 40);
            $table->text('description')->nullable();
            $table->string('location', 180)->nullable();
            $table->timestampTz('provider_occurred_at')->nullable(); // Never fabricated if missing
            $table->timestampTz('received_at')->useCurrent();
            $table->jsonb('raw_payload')->nullable();

            $table->unique(['shipment_id', 'provider_event_hash']);
            $table->index(['shipment_id', 'received_at']);
        });

        Schema::create('delivery_sync_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('delivery_account_id')->constrained('delivery_accounts')->restrictOnDelete();
            $table->string('status', 32); // success | rate_limited | auth_failed | failed
            $table->unsignedInteger('shipments_checked')->default(0);
            $table->unsignedInteger('events_ingested')->default(0);
            $table->text('error_message')->nullable();
            $table->timestampTz('started_at');
            $table->timestampTz('finished_at')->nullable();

            $table->index(['delivery_account_id', 'started_at']);
        });

        Schema::create('followup_cases', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('shipment_id')->nullable()->constrained('shipments')->restrictOnDelete();
            $table->string('pool_type', 32)->default('merchant'); // merchant | souknet_shared
            $table->string('reason', 60);
            $table->string('status', 32)->default('open'); // open | assigned | in_progress | scheduled | escalated | resolved | closed
            $table->smallInteger('priority')->default(0);
            $table->unsignedSmallInteger('attempt_count')->default(0);
            $table->timestampTz('next_eligible_at')->useCurrent();
            $table->text('resolution_summary')->nullable();
            $table->timestampTz('resolved_at')->nullable();
            $table->timestampTz('closed_at')->nullable();
            $table->timestampsTz();

            $table->index(['pool_type', 'status', 'next_eligible_at', 'organization_id', 'priority'], 'followup_cases_fair_queue_idx');
            $table->index(['organization_id', 'status']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                "CREATE UNIQUE INDEX followup_cases_one_active_per_order_reason_idx ON followup_cases (order_id, reason) WHERE status NOT IN ('resolved', 'closed')"
            );
        }

        Schema::create('followup_assignments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('followup_case_id')->constrained('followup_cases')->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('agents')->restrictOnDelete();
            $table->timestampTz('assigned_at');
            $table->timestampTz('expires_at');
            $table->timestampTz('released_at')->nullable();
            $table->string('release_reason', 40)->nullable();
            $table->timestampsTz();

            $table->index(['agent_id', 'released_at']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX followup_assignments_one_active_per_case_idx ON followup_assignments (followup_case_id) WHERE released_at IS NULL'
            );
        }

        Schema::create('followup_attempts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('followup_case_id')->constrained('followup_cases')->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('agents')->restrictOnDelete();
            $table->string('target', 24)->default('customer'); // customer | carrier
            $table->string('outcome', 48);
            $table->text('notes')->nullable();
            $table->timestampTz('callback_at')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['followup_case_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('followup_attempts');
        Schema::dropIfExists('followup_assignments');
        Schema::dropIfExists('followup_cases');
        Schema::dropIfExists('delivery_sync_logs');
        Schema::dropIfExists('shipment_tracking_events');
        Schema::dropIfExists('shipments');
        Schema::dropIfExists('delivery_accounts');
        Schema::dropIfExists('delivery_companies');
    }
};
