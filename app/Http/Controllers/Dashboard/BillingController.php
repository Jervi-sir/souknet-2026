<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Billing\Actions\SubscribeOrganizationAction;
use App\Domains\Billing\Enums\BillingCycle;
use App\Domains\Billing\Models\Invoice;
use App\Domains\Billing\Models\Plan;
use App\Domains\Billing\Models\Subscription;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        $user = request()->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'billing.view_subscription'), 403);

        $plans = Plan::query()
            ->where('is_active', true)
            ->orderBy('monthly_price_minor')
            ->get()
            ->map(static fn (Plan $p): array => [
                'code' => $p->code,
                'name' => $p->name,
                'description' => $p->description,
                'monthly_price_minor' => $p->monthly_price_minor,
                'annual_price_minor' => $p->annual_price_minor,
                'currency_code' => $p->currency_code,
                'features' => $p->features,
                'limits' => $p->limits,
            ])
            ->all();

        $currentSub = Subscription::query()
            ->with('plan')
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->first();

        $invoices = Invoice::query()
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(static fn (Invoice $i): array => [
                'ulid' => $i->ulid,
                'invoice_number' => $i->invoice_number,
                'status' => $i->status->value,
                'amount_minor' => $i->amount_minor,
                'currency_code' => $i->currency_code,
                'due_at' => $i->due_at?->toIso8601String(),
                'paid_at' => $i->paid_at?->toIso8601String(),
            ])
            ->all();

        return Inertia::render('dashboard/billing/index', [
            'plans' => $plans,
            'currentSubscription' => $currentSub !== null ? [
                'plan_code' => $currentSub->plan->code ?? '',
                'plan_name' => $currentSub->plan->name ?? '',
                'status' => $currentSub->status->value,
                'billing_cycle' => $currentSub->billing_cycle->value,
                'current_period_ends_at' => $currentSub->current_period_ends_at?->toIso8601String(),
            ] : null,
            'invoices' => $invoices,
            'canManageSubscription' => $user->hasOrganizationPermission($organization, 'billing.manage_subscription'),
        ]);
    }

    public function subscribe(
        Request $request,
        TenantContext $tenantContext,
        SubscribeOrganizationAction $subscribe,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        $user = $request->user();
        abort_unless($user !== null && $user->hasOrganizationPermission($organization, 'billing.manage_subscription'), 403);

        /** @var array{plan_code: string, billing_cycle: string} $validated */
        $validated = $request->validate([
            'plan_code' => ['required', 'string', 'exists:plans,code'],
            'billing_cycle' => ['required', 'string', Rule::in(array_map(static fn (BillingCycle $c): string => $c->value, BillingCycle::cases()))],
        ]);

        $plan = Plan::query()->where('code', $validated['plan_code'])->where('is_active', true)->firstOrFail();

        $subscribe->execute(
            organization: $organization,
            plan: $plan,
            cycle: BillingCycle::from($validated['billing_cycle']),
            actor: $user,
        );

        return back()->with('status', "Subscribed to {$plan->name} plan.");
    }
}
