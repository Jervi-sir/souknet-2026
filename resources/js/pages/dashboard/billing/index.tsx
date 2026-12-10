import { Head, router } from '@inertiajs/react';
import {
    Calendar,
    Check,
    ChevronDown,
    ChevronUp,
    CreditCard,
    Receipt,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index, subscribe } from '@/routes/dashboard/billing';

type PlanRow = {
    code: string;
    name: string;
    description: string | null;
    monthly_price_minor: number;
    annual_price_minor: number;
    currency_code: string;
    features: Record<string, boolean>;
    limits: Record<string, number>;
};

type BillingIndexProps = {
    plans: PlanRow[];
    currentSubscription: {
        plan_code: string;
        plan_name: string;
        status: string;
        billing_cycle: string;
        current_period_ends_at: string | null;
    } | null;
    invoices: Array<{
        ulid: string;
        invoice_number: string;
        status: string;
        amount_minor: number;
        currency_code: string;
        due_at: string | null;
        paid_at: string | null;
    }>;
    canManageSubscription: boolean;
};

const formatDate = (iso: string | null): string => {
    if (!iso) {
        return '—';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

export default function BillingIndex({
    plans,
    currentSubscription,
    invoices,
    canManageSubscription,
}: BillingIndexProps) {
    const [subscriptionExpanded, setSubscriptionExpanded] = useState(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(
        currentSubscription?.billing_cycle === 'annual' ? 'annual' : 'monthly',
    );

    const activePlan = plans.find(
        (p) => p.code === currentSubscription?.plan_code,
    );

    const handleSelectPlan = (planCode: string) => {
        router.post(
            subscribe().url,
            { plan_code: planCode, billing_cycle: billingCycle },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Billing & Subscriptions" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Billing & Subscriptions"
                    description="Review your invoice history and manage your organization's subscription plan."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {currentSubscription ? (
                                <StatusBadge
                                    label={`${currentSubscription.plan_name} · ${currentSubscription.status}`}
                                    tone="success"
                                />
                            ) : (
                                <StatusBadge
                                    label="No Plan Selected"
                                    tone="info"
                                />
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    setSubscriptionExpanded((prev) => !prev)
                                }
                                aria-expanded={subscriptionExpanded}
                            >
                                <Sparkles className="me-1.5 size-3.5 text-primary" />
                                {subscriptionExpanded
                                    ? 'Hide Plans'
                                    : 'Manage Subscription'}
                                {subscriptionExpanded ? (
                                    <ChevronUp className="ms-1.5 size-3.5" />
                                ) : (
                                    <ChevronDown className="ms-1.5 size-3.5" />
                                )}
                            </Button>
                        </div>
                    }
                />

                {/* Expandable Subscription & Plan Selector */}
                {subscriptionExpanded && (
                    <SettingsCard>
                        <SettingsSection
                            title="Current subscription"
                            description="Your active plan entitlements, billing cycle, and renewal schedule."
                        >
                            <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-border bg-secondary/30 p-4">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-base font-semibold text-foreground">
                                            {currentSubscription?.plan_name ??
                                                'No active plan'}
                                        </span>
                                        {currentSubscription && (
                                            <StatusBadge
                                                label={
                                                    currentSubscription.billing_cycle
                                                }
                                                tone="neutral"
                                            />
                                        )}
                                    </div>
                                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Calendar className="size-3.5" />
                                        {currentSubscription?.current_period_ends_at
                                            ? `Current period ends ${formatDate(currentSubscription.current_period_ends_at)}`
                                            : 'Select a plan below to activate billing entitlements.'}
                                    </p>
                                </div>

                                {activePlan && (
                                    <div className="text-end">
                                        <div className="text-lg font-semibold text-foreground">
                                            {activePlan.monthly_price_minor ===
                                            0 ? (
                                                'Free'
                                            ) : (
                                                <MoneyDisplay
                                                    amountMinor={
                                                        currentSubscription?.billing_cycle ===
                                                        'annual'
                                                            ? activePlan.annual_price_minor
                                                            : activePlan.monthly_price_minor
                                                    }
                                                    currency={
                                                        activePlan.currency_code
                                                    }
                                                />
                                            )}
                                        </div>
                                        <p className="text-[11px] text-muted-foreground">
                                            per{' '}
                                            {currentSubscription?.billing_cycle ===
                                            'annual'
                                                ? 'year'
                                                : 'month'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </SettingsSection>

                        <SettingsSection
                            title="Available plans"
                            description="Switch plans or billing cycle anytime. Historical business data is always preserved."
                            aside={
                                <div className="mt-3 inline-flex rounded border border-border bg-secondary/40 p-0.5 text-xs">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setBillingCycle('monthly')
                                        }
                                        className={cn(
                                            'rounded px-3 py-1 font-medium transition-colors',
                                            billingCycle === 'monthly'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        Monthly
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setBillingCycle('annual')
                                        }
                                        className={cn(
                                            'rounded px-3 py-1 font-medium transition-colors',
                                            billingCycle === 'annual'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        Annual
                                    </button>
                                </div>
                            }
                        >
                            <div className="grid gap-4 lg:grid-cols-3">
                                {plans.map((plan) => {
                                    const isCurrent =
                                        currentSubscription?.plan_code ===
                                            plan.code &&
                                        currentSubscription.billing_cycle ===
                                            billingCycle;
                                    const priceMinor =
                                        billingCycle === 'annual'
                                            ? plan.annual_price_minor
                                            : plan.monthly_price_minor;

                                    return (
                                        <div
                                            key={plan.code}
                                            className={cn(
                                                'flex flex-col justify-between rounded border bg-background p-4',
                                                isCurrent
                                                    ? 'border-primary'
                                                    : 'border-border',
                                            )}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <h3 className="text-sm font-semibold text-foreground">
                                                        {plan.name}
                                                    </h3>
                                                    {currentSubscription?.plan_code ===
                                                        plan.code && (
                                                        <StatusBadge
                                                            label="Current"
                                                            tone="success"
                                                        />
                                                    )}
                                                </div>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {plan.description}
                                                </p>

                                                <div className="mt-3 text-xl font-semibold text-foreground">
                                                    {priceMinor === 0 ? (
                                                        'Free'
                                                    ) : (
                                                        <>
                                                            <MoneyDisplay
                                                                amountMinor={
                                                                    priceMinor
                                                                }
                                                                currency={
                                                                    plan.currency_code
                                                                }
                                                            />
                                                            <span className="ms-1 text-xs font-normal text-muted-foreground">
                                                                /{' '}
                                                                {billingCycle ===
                                                                'annual'
                                                                    ? 'yr'
                                                                    : 'mo'}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>

                                                <ul className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs">
                                                    {Object.entries(
                                                        plan.features,
                                                    )
                                                        .filter(
                                                            ([, enabled]) =>
                                                                enabled,
                                                        )
                                                        .map(([feature]) => (
                                                            <li
                                                                key={feature}
                                                                className="flex items-center gap-2 text-foreground"
                                                            >
                                                                <Check className="size-3.5 shrink-0 text-primary" />
                                                                <span>
                                                                    {feature.replaceAll(
                                                                        '_',
                                                                        ' ',
                                                                    )}
                                                                </span>
                                                            </li>
                                                        ))}
                                                </ul>
                                            </div>

                                            {canManageSubscription && (
                                                <div className="mt-4">
                                                    <Button
                                                        variant={
                                                            isCurrent
                                                                ? 'outline'
                                                                : 'default'
                                                        }
                                                        size="sm"
                                                        className="w-full"
                                                        disabled={isCurrent}
                                                        onClick={() =>
                                                            handleSelectPlan(
                                                                plan.code,
                                                            )
                                                        }
                                                    >
                                                        <CreditCard className="me-1.5 size-3.5" />
                                                        {isCurrent
                                                            ? 'Active Plan'
                                                            : `Switch to ${plan.name}`}
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </SettingsSection>
                    </SettingsCard>
                )}

                {/* Invoice History (shown first by default) */}
                {invoices.length === 0 ? (
                    <EmptyState
                        icon={Receipt}
                        title="No invoices yet"
                        description="Invoices generated for paid subscription plans will appear here."
                        action={
                            !subscriptionExpanded ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        setSubscriptionExpanded(true)
                                    }
                                >
                                    View Subscription Plans
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <div className="flex items-center justify-between border-b border-border px-4 py-3">
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Invoice History
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    All subscription invoices issued for this
                                    organization.
                                </p>
                            </div>
                            <span className="text-xs text-muted-foreground">
                                {invoices.length} invoice
                                {invoices.length === 1 ? '' : 's'}
                            </span>
                        </div>
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Invoice
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Due Date
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Paid Date
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Amount
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {invoices.map((inv) => (
                                    <tr key={inv.ulid}>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 font-medium text-foreground"
                                        >
                                            {inv.invoice_number}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={inv.status}
                                                tone={
                                                    inv.status === 'paid'
                                                        ? 'success'
                                                        : 'warning'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {formatDate(inv.due_at)}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {formatDate(inv.paid_at)}
                                        </td>
                                        <td className="px-4 py-3 text-end font-medium">
                                            <MoneyDisplay
                                                amountMinor={inv.amount_minor}
                                                currency={inv.currency_code}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

BillingIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Billing', href: index() },
    ],
};
