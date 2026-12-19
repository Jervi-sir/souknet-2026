import { Banknote, CheckCircle2, Plus, ShoppingBag, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MoneyDisplay } from '../components/money-display';
import { PageHeader } from '../components/page-header';
import { StatusBadge } from '../components/status-badge';

const SAMPLE_KPIS = [
    { label: 'Total Orders', value: '1,248', icon: ShoppingBag },
    { label: 'Confirmed Rate', value: '82.4%', icon: CheckCircle2 },
    { label: 'In Transit', value: '164', icon: Truck },
    { label: 'Revenue (COD)', amountMinor: 482500000, icon: Banknote },
];

const SAMPLE_ORDERS = [
    {
        reference: 'ORD-2026-00412',
        customer: 'Karim Benali',
        phone: '0550 12 34 56',
        wilaya: '16 - Alger',
        status: 'accepted',
        confirmation: 'confirmed',
        totalMinor: 390000,
    },
    {
        reference: 'ORD-2026-00411',
        customer: 'Amina Khelifi',
        phone: '0661 98 76 54',
        wilaya: '31 - Oran',
        status: 'pending',
        confirmation: 'queued',
        totalMinor: 520000,
    },
    {
        reference: 'ORD-2026-00410',
        customer: 'Youssef Mansouri',
        phone: '0770 44 55 66',
        wilaya: '25 - Constantine',
        status: 'completed',
        confirmation: 'confirmed',
        totalMinor: 270000,
    },
];

/**
 * Reference Dashboard Overview Pattern (Header + 4-Card KPI Strip + Editorial Table).
 * Pair with TanStack Query (`useQuery`) and TanStack Table (`@tanstack/react-table`).
 */
export function DashboardOverviewExample() {
    return (
        <div className="flex flex-1 flex-col gap-4">
            <PageHeader
                title="Store Overview"
                description="Real-time COD orders, confirmation throughput, and warehouse activity."
                actions={
                    <Button size="sm">
                        <Plus className="me-1.5 size-4" />
                        New Order
                    </Button>
                }
            />

            {/* 4-Card KPI Strip */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SAMPLE_KPIS.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <div
                            key={kpi.label}
                            className="rounded border border-border bg-card p-4"
                        >
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>{kpi.label}</span>
                                <Icon className="size-4" />
                            </div>
                            <div className="mt-2 text-xl font-semibold text-foreground tabular-nums">
                                {kpi.amountMinor !== undefined ? (
                                    <MoneyDisplay
                                        amountMinor={kpi.amountMinor}
                                    />
                                ) : (
                                    kpi.value
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Editorial Data Table */}
            <div className="overflow-x-auto rounded border border-border bg-card">
                <table className="w-full border-collapse text-start text-sm">
                    <thead>
                        <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                            <th className="px-4 py-3 text-start">Order</th>
                            <th className="px-4 py-3 text-start">Customer</th>
                            <th className="px-4 py-3 text-start">Wilaya</th>
                            <th className="px-4 py-3 text-start">Status</th>
                            <th className="px-4 py-3 text-end">Total COD</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {SAMPLE_ORDERS.map((row) => (
                            <tr
                                key={row.reference}
                                className="hover:bg-secondary/20"
                            >
                                <td className="px-4 py-3 font-semibold text-foreground">
                                    {row.reference}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="font-medium text-foreground">
                                        {row.customer}
                                    </div>
                                    <div
                                        dir="ltr"
                                        className="text-xs text-muted-foreground tabular-nums"
                                    >
                                        {row.phone}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">
                                    {row.wilaya}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex flex-wrap gap-1.5">
                                        <StatusBadge
                                            label={row.status}
                                            tone={
                                                row.status === 'completed'
                                                    ? 'success'
                                                    : row.status === 'pending'
                                                      ? 'warning'
                                                      : 'info'
                                            }
                                        />
                                        <StatusBadge
                                            label={row.confirmation}
                                            tone="neutral"
                                        />
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-end font-semibold">
                                    <MoneyDisplay
                                        amountMinor={row.totalMinor}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
