import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Banknote,
    Building2,
    CheckCircle2,
    PhoneCall,
    Plus,
    ShoppingBag,
    Truck,
} from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index as confirmationIndex } from '@/routes/dashboard/confirmation';
import { index as financeIndex } from '@/routes/dashboard/finance';
import { index as followupIndex } from '@/routes/dashboard/followup';
import {
    create as ordersCreate,
    index as ordersIndex,
    show as ordersShow,
} from '@/routes/dashboard/orders';
import { onboarding } from '@/routes/organizations';

type DashboardAnalytics = {
    orders: {
        total: number;
        pending_confirmation: number;
        confirmed: number;
        delivered: number;
        returned_or_cancelled: number;
        confirmation_rate: number;
        delivery_rate: number;
    };
    finance: {
        gross_cod_minor: number;
        cod_held_minor: number;
        cod_reconciled_minor: number;
        currency_code: string;
    };
    operations: {
        open_followup_count: number;
        active_products_count: number;
        published_landing_pages_count: number;
    };
    channels: Array<{
        source: string;
        count: number;
        revenue_minor: number;
    }>;
    top_wilayas: Array<{
        name: string;
        count: number;
        revenue_minor: number;
    }>;
    recent_orders: Array<{
        ulid: string;
        reference: string;
        customer_name: string;
        source: string;
        status: string;
        confirmation_status: string;
        delivery_status: string;
        total_minor: number;
        currency_code: string;
        created_at: string | null;
    }>;
};

type DashboardProps = {
    analytics: DashboardAnalytics | null;
};

export default function Dashboard({ analytics }: DashboardProps) {
    const { tenancy } = usePage().props;
    const organization = tenancy.currentOrganization;

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {organization === null || analytics === null ? (
                    <EmptyState
                        icon={Building2}
                        title="Create your first organization"
                        description="Organizations isolate your stores, products, customers, orders, and delivery accounts on Souknet."
                        action={
                            <Button asChild>
                                <Link href={onboarding().url}>
                                    <Plus className="me-1.5 size-4" />
                                    Create Organization
                                </Link>
                            </Button>
                        }
                    />
                ) : (
                    <>
                        <PageHeader
                            title={organization.name}
                            description={`Operational overview · ${analytics.operations.active_products_count} active products · ${analytics.operations.published_landing_pages_count} live landing pages`}
                            actions={
                                <div className="flex items-center gap-2">
                                    <StatusBadge
                                        label={
                                            organization.role_label ?? 'Member'
                                        }
                                        tone="neutral"
                                    />
                                    <Button size="sm" asChild>
                                        <Link href={ordersCreate().url}>
                                            <Plus className="me-1.5 size-4" />
                                            New Order
                                        </Link>
                                    </Button>
                                </div>
                            }
                        />

                        {/* Primary Operational KPIs */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Total Orders</span>
                                    <ShoppingBag className="size-4" />
                                </div>
                                <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
                                    {analytics.orders.total}
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {analytics.orders.pending_confirmation}{' '}
                                    awaiting confirmation
                                </div>
                            </div>

                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Confirmation Rate</span>
                                    <PhoneCall className="size-4" />
                                </div>
                                <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
                                    {analytics.orders.confirmation_rate}%
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {analytics.orders.confirmed} confirmed
                                    orders
                                </div>
                            </div>

                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Delivery Rate</span>
                                    <Truck className="size-4" />
                                </div>
                                <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
                                    {analytics.orders.delivery_rate}%
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {analytics.orders.delivered} delivered ·{' '}
                                    {analytics.orders.returned_or_cancelled}{' '}
                                    returned/cancelled
                                </div>
                            </div>

                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Gross COD Volume</span>
                                    <Banknote className="size-4" />
                                </div>
                                <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">
                                    <MoneyDisplay
                                        amountMinor={
                                            analytics.finance.gross_cod_minor
                                        }
                                        currency={
                                            analytics.finance.currency_code
                                        }
                                    />
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    Held:{' '}
                                    <MoneyDisplay
                                        amountMinor={
                                            analytics.finance.cod_held_minor
                                        }
                                        currency={
                                            analytics.finance.currency_code
                                        }
                                    />{' '}
                                    · Reconciled:{' '}
                                    <MoneyDisplay
                                        amountMinor={
                                            analytics.finance
                                                .cod_reconciled_minor
                                        }
                                        currency={
                                            analytics.finance.currency_code
                                        }
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Quick Operational Queue Links */}
                        <div className="grid gap-4 md:grid-cols-3">
                            <Link
                                href={confirmationIndex().url}
                                className="flex items-center justify-between rounded border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/50"
                            >
                                <span className="flex items-center gap-2 font-medium text-foreground">
                                    <CheckCircle2 className="size-4 text-primary" />
                                    Confirmation Queue
                                </span>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {analytics.orders.pending_confirmation}{' '}
                                    pending
                                </span>
                            </Link>
                            <Link
                                href={followupIndex().url}
                                className="flex items-center justify-between rounded border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/50"
                            >
                                <span className="flex items-center gap-2 font-medium text-foreground">
                                    <AlertTriangle className="size-4 text-warning" />
                                    Follow-Up Exceptions
                                </span>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {analytics.operations.open_followup_count}{' '}
                                    open
                                </span>
                            </Link>
                            <Link
                                href={financeIndex().url}
                                className="flex items-center justify-between rounded border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/50"
                            >
                                <span className="flex items-center gap-2 font-medium text-foreground">
                                    <Banknote className="size-4 text-primary" />
                                    COD Reconciliation
                                </span>
                                <ArrowRight className="size-4 text-muted-foreground" />
                            </Link>
                        </div>

                        {/* Breakdowns: Channels + Top Wilayas */}
                        <div className="grid gap-6 lg:grid-cols-2">
                            <div className="rounded border border-border bg-card p-5">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Orders by Channel
                                </h2>
                                {analytics.channels.length === 0 ? (
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        No orders recorded yet.
                                    </p>
                                ) : (
                                    <div className="mt-4 space-y-3">
                                        {analytics.channels.map((ch) => (
                                            <div
                                                key={ch.source}
                                                className="flex items-center justify-between border-b border-border pb-2.5 text-sm last:border-b-0 last:pb-0"
                                            >
                                                <span className="font-medium text-foreground capitalize">
                                                    {ch.source.replace(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </span>
                                                <div className="flex items-center gap-4 tabular-nums">
                                                    <span className="text-xs text-muted-foreground">
                                                        {ch.count} orders
                                                    </span>
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            ch.revenue_minor
                                                        }
                                                        currency={
                                                            analytics.finance
                                                                .currency_code
                                                        }
                                                        className="font-medium text-foreground"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="rounded border border-border bg-card p-5">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Top Wilayas
                                </h2>
                                {analytics.top_wilayas.length === 0 ? (
                                    <p className="mt-3 text-sm text-muted-foreground">
                                        No wilaya distribution data yet.
                                    </p>
                                ) : (
                                    <div className="mt-4 space-y-3">
                                        {analytics.top_wilayas.map((w) => (
                                            <div
                                                key={w.name}
                                                className="flex items-center justify-between border-b border-border pb-2.5 text-sm last:border-b-0 last:pb-0"
                                            >
                                                <span className="font-medium text-foreground">
                                                    {w.name}
                                                </span>
                                                <div className="flex items-center gap-4 tabular-nums">
                                                    <span className="text-xs text-muted-foreground">
                                                        {w.count} orders
                                                    </span>
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            w.revenue_minor
                                                        }
                                                        currency={
                                                            analytics.finance
                                                                .currency_code
                                                        }
                                                        className="font-medium text-foreground"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Recent Orders */}
                        <div className="rounded border border-border bg-card">
                            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Recent Orders
                                </h2>
                                <Link
                                    href={ordersIndex().url}
                                    className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                                >
                                    View all orders
                                    <ArrowRight className="ms-1 size-3.5" />
                                </Link>
                            </div>
                            {analytics.recent_orders.length === 0 ? (
                                <div className="p-6 text-center text-sm text-muted-foreground">
                                    No orders yet. Create a manual order or
                                    share your storefront / landing page.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-start text-sm">
                                        <thead>
                                            <tr className="border-b border-border bg-secondary/40 text-xs font-medium text-muted-foreground">
                                                <th className="px-4 py-2.5 text-start">
                                                    Reference
                                                </th>
                                                <th className="px-4 py-2.5 text-start">
                                                    Customer
                                                </th>
                                                <th className="px-4 py-2.5 text-start">
                                                    Channel
                                                </th>
                                                <th className="px-4 py-2.5 text-start">
                                                    Confirmation
                                                </th>
                                                <th className="px-4 py-2.5 text-start">
                                                    Delivery
                                                </th>
                                                <th className="px-4 py-2.5 text-end">
                                                    Total
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {analytics.recent_orders.map(
                                                (order) => (
                                                    <tr key={order.ulid}>
                                                        <td className="px-4 py-3 font-medium">
                                                            <Link
                                                                href={
                                                                    ordersShow(
                                                                        order.ulid,
                                                                    ).url
                                                                }
                                                                className="text-primary hover:underline"
                                                            >
                                                                {
                                                                    order.reference
                                                                }
                                                            </Link>
                                                        </td>
                                                        <td className="px-4 py-3 text-foreground">
                                                            {
                                                                order.customer_name
                                                            }
                                                        </td>
                                                        <td className="px-4 py-3 text-xs text-muted-foreground capitalize">
                                                            {order.source.replace(
                                                                '_',
                                                                ' ',
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <StatusBadge
                                                                label={
                                                                    order.confirmation_status
                                                                }
                                                                tone={
                                                                    order.confirmation_status ===
                                                                    'confirmed'
                                                                        ? 'success'
                                                                        : 'info'
                                                                }
                                                            />
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <StatusBadge
                                                                label={
                                                                    order.delivery_status
                                                                }
                                                                tone={
                                                                    order.delivery_status ===
                                                                    'delivered'
                                                                        ? 'success'
                                                                        : 'neutral'
                                                                }
                                                            />
                                                        </td>
                                                        <td className="px-4 py-3 text-end">
                                                            <MoneyDisplay
                                                                amountMinor={
                                                                    order.total_minor
                                                                }
                                                                currency={
                                                                    order.currency_code
                                                                }
                                                            />
                                                        </td>
                                                    </tr>
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
