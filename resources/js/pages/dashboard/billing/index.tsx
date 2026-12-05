import { Head, router } from '@inertiajs/react';
import { Check, CreditCard, Receipt } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index, subscribe } from '@/routes/dashboard/billing';

type BillingIndexProps = {
    plans: Array<{
        code: string;
        name: string;
        description: string | null;
        monthly_price_minor: number;
        annual_price_minor: number;
        currency_code: string;
        features: Record<string, boolean>;
        limits: Record<string, number>;
    }>;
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

export default function BillingIndex({
    plans,
    currentSubscription,
    invoices,
    canManageSubscription,
}: BillingIndexProps) {
    const handleSelectPlan = (planCode: string) => {
        router.post(
            subscribe().url,
            { plan_code: planCode, billing_cycle: 'monthly' },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Billing & Subscriptions" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Billing & Subscriptions"
                    description="Manage your organization's service entitlements and invoices. Plan changes never delete historical business data."
                    actions={
                        currentSubscription ? (
                            <StatusBadge
                                label={`${currentSubscription.plan_name} · ${currentSubscription.status}`}
                                tone="success"
                            />
                        ) : (
                            <StatusBadge label="No Plan Selected" tone="info" />
                        )
                    }
                />

                <div className="grid gap-4 lg:grid-cols-3">
                    {plans.map((plan) => {
                        const isCurrent =
                            currentSubscription?.plan_code === plan.code;
                        return (
                            <div
                                key={plan.code}
                                className={`flex flex-col justify-between rounded border bg-card p-6 ${
                                    isCurrent
                                        ? 'border-primary'
                                        : 'border-border'
                                }`}
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-lg font-semibold text-foreground">
                                            {plan.name}
                                        </h2>
                                        {isCurrent && (
                                            <StatusBadge
                                                label="Current"
                                                tone="success"
                                            />
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {plan.description}
                                    </p>
                                    <div className="mt-4 text-2xl font-semibold text-foreground">
                                        {plan.monthly_price_minor === 0 ? (
                                            'Free'
                                        ) : (
                                            <>
                                                <MoneyDisplay
                                                    amountMinor={
                                                        plan.monthly_price_minor
                                                    }
                                                    currency={
                                                        plan.currency_code
                                                    }
                                                />
                                                <span className="ms-1 text-xs font-normal text-muted-foreground">
                                                    / mo
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    <ul className="mt-4 space-y-1.5 border-t border-border pt-4 text-xs">
                                        {Object.entries(plan.features)
                                            .filter(([, enabled]) => enabled)
                                            .map(([feature]) => (
                                                <li
                                                    key={feature}
                                                    className="flex items-center gap-2 text-foreground"
                                                >
                                                    <Check className="size-3.5 text-primary" />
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
                                    <div className="mt-6">
                                        <Button
                                            variant={
                                                isCurrent
                                                    ? 'outline'
                                                    : 'default'
                                            }
                                            className="w-full"
                                            disabled={isCurrent}
                                            onClick={() =>
                                                handleSelectPlan(plan.code)
                                            }
                                        >
                                            <CreditCard className="me-1.5 size-4" />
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

                {invoices.length === 0 ? (
                    <EmptyState
                        icon={Receipt}
                        title="No invoices yet"
                        description="Invoices generated for paid subscription plans will appear here."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Invoice
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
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
