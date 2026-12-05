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
        Schema::create('carrier_remittances', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('delivery_account_id')->constrained('delivery_accounts')->restrictOnDelete();
            $table->string('reference', 80);
            $table->bigInteger('expected_gross_minor')->default(0);
            $table->bigInteger('carrier_fees_minor')->default(0);
            $table->bigInteger('expected_net_minor')->default(0);
            $table->bigInteger('received_minor')->default(0);
            $table->bigInteger('discrepancy_minor')->default(0);
            $table->char('currency_code', 3)->default('DZD');
            $table->string('status', 32)->default('reconciled'); // reconciled | disputed
            $table->text('notes')->nullable();
            $table->foreignId('reconciled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('reconciled_at')->useCurrent();
            $table->timestampsTz();

            $table->unique(['organization_id', 'reference']);
            $table->index(['organization_id', 'status']);
        });

        Schema::create('cod_ledger_entries', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->restrictOnDelete();
            $table->foreignId('shipment_id')->nullable()->constrained('shipments')->restrictOnDelete();
            $table->foreignId('carrier_remittance_id')->nullable()->constrained('carrier_remittances')->restrictOnDelete();
            $table->string('entry_type', 40); // cod_held | cod_remitted | delivery_fee | return_fee | adjustment
            $table->bigInteger('amount_minor');
            $table->char('currency_code', 3)->default('DZD');
            $table->text('notes')->nullable();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('created_at')->useCurrent();

            $table->index(['organization_id', 'entry_type', 'created_at']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                "CREATE UNIQUE INDEX cod_ledger_one_held_per_shipment_idx ON cod_ledger_entries (shipment_id, entry_type) WHERE shipment_id IS NOT NULL AND entry_type = 'cod_held'"
            );
        }

        Schema::create('plans', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->bigInteger('monthly_price_minor')->default(0);
            $table->bigInteger('annual_price_minor')->default(0);
            $table->char('currency_code', 3)->default('DZD');
            $table->jsonb('features')->default('{}');
            $table->jsonb('limits')->default('{}');
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();
        });

        Schema::create('subscriptions', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('plan_id')->constrained('plans')->restrictOnDelete();
            $table->string('status', 32)->default('active'); // trialing | active | past_due | grace_period | expired | cancelled
            $table->string('billing_cycle', 16)->default('monthly'); // monthly | annual
            $table->timestampTz('current_period_starts_at');
            $table->timestampTz('current_period_ends_at')->nullable();
            $table->timestampTz('grace_ends_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampsTz();

            $table->index(['organization_id', 'status']);
            $table->index(['status', 'current_period_ends_at']);
        });

        Schema::create('invoices', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26)->unique();
            $table->foreignId('organization_id')->constrained('organizations')->restrictOnDelete();
            $table->foreignId('subscription_id')->nullable()->constrained('subscriptions')->restrictOnDelete();
            $table->string('invoice_number', 60)->unique();
            $table->string('status', 24)->default('open'); // draft | open | paid | void
            $table->bigInteger('amount_minor')->default(0);
            $table->char('currency_code', 3)->default('DZD');
            $table->timestampTz('due_at')->nullable();
            $table->timestampTz('paid_at')->nullable();
            $table->string('external_payment_reference', 120)->nullable()->unique();
            $table->timestampsTz();

            $table->index(['organization_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('plans');
        Schema::dropIfExists('cod_ledger_entries');
        Schema::dropIfExists('carrier_remittances');
    }
};
