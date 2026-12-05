<?php

declare(strict_types=1);

namespace App\Domains\Billing\Actions;

use App\Domains\Authorization\Support\AuditLogger;
use App\Domains\Billing\Enums\BillingCycle;
use App\Domains\Billing\Enums\InvoiceStatus;
use App\Domains\Billing\Enums\SubscriptionStatus;
use App\Domains\Billing\Models\Invoice;
use App\Domains\Billing\Models\Plan;
use App\Domains\Billing\Models\Subscription;
use App\Domains\Organizations\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class SubscribeOrganizationAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function execute(
        Organization $organization,
        Plan $plan,
        BillingCycle $cycle = BillingCycle::Monthly,
        ?User $actor = null,
    ): Subscription {
        return DB::transaction(function () use ($organization, $plan, $cycle, $actor): Subscription {
            $now = now()->utc();

            // Cancel any previous active/trialing subscription cleanly without touching business data (BR-06).
            Subscription::query()
                ->where('organization_id', $organization->id)
                ->whereIn('status', [SubscriptionStatus::Active, SubscriptionStatus::Trialing, SubscriptionStatus::GracePeriod])
                ->update([
                    'status' => SubscriptionStatus::Cancelled,
                    'cancelled_at' => $now,
                ]);

            $amountMinor = $cycle === BillingCycle::Annual
                ? $plan->annual_price_minor
                : $plan->monthly_price_minor;

            $periodEnd = $cycle === BillingCycle::Annual
                ? $now->copy()->addYear()
                : $now->copy()->addMonth();

            $subscription = Subscription::query()->create([
                'ulid' => (string) Str::ulid(),
                'organization_id' => $organization->id,
                'plan_id' => $plan->id,
                'status' => SubscriptionStatus::Active,
                'billing_cycle' => $cycle,
                'current_period_starts_at' => $now,
                'current_period_ends_at' => $amountMinor > 0 ? $periodEnd : null,
            ]);

            if ($amountMinor > 0) {
                Invoice::query()->create([
                    'ulid' => (string) Str::ulid(),
                    'organization_id' => $organization->id,
                    'subscription_id' => $subscription->id,
                    'invoice_number' => 'INV-'.$now->format('ym').'-'.strtoupper(Str::random(6)),
                    'status' => InvoiceStatus::Open,
                    'amount_minor' => $amountMinor,
                    'currency_code' => $plan->currency_code,
                    'due_at' => $now->copy()->addDays(7),
                ]);
            }

            $this->auditLogger->record(
                action: 'billing.subscription_changed',
                actor: $actor,
                organization: $organization,
                auditable: $subscription,
                metadata: [
                    'plan_code' => $plan->code,
                    'billing_cycle' => $cycle->value,
                    'amount_minor' => $amountMinor,
                ],
            );

            return $subscription->load('plan');
        });
    }
}
