import { Head } from '@inertiajs/react';
import { CheckCircle2, PhoneCall } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import {
    confirmed as confirmedRoute,
    workspace,
} from '@/routes/agent/confirmation';

type ConfirmedOrderEntry = {
    id: number;
    confirmed_at: string;
    notes: string | null;
    organization_name: string;
    store_name: string | null;
    order: {
        ulid: string;
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_name: string | null;
        commune_name: string | null;
        total_minor: number;
        currency_code: string;
        status: string;
        fulfillment_status: string;
        delivery_status: string;
        items: Array<{
            id: number;
            product_name: string;
            variant_name: string;
            quantity: number;
            line_total_minor: number;
            currency_code: string;
        }>;
    };
};

type ConfirmedOrdersProps = {
    orders: ConfirmedOrderEntry[];
};

export default function ConfirmationAgentConfirmed({
    orders,
}: ConfirmedOrdersProps) {
    return (
        <>
            <Head title="Confirmed Orders" />
            <div className="flex flex-1 flex-col gap-4">
                <PageHeader
                    title="Confirmed Orders"
                    description={`History of orders confirmed by you (${orders.length}).`}
                />

                {orders.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle2}
                        title="No confirmed orders yet"
                        description="Orders you confirm in the Confirmation Queue will appear here."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Order
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Location
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Items
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total COD
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Confirmed At
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {orders.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-foreground">
                                                {entry.order.reference}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {entry.organization_name}
                                                {entry.store_name
                                                    ? ` · ${entry.store_name}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {entry.order.customer_name}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                <span
                                                    dir="ltr"
                                                    className="tabular-nums"
                                                >
                                                    {entry.order.customer_phone}
                                                </span>
                                                <a
                                                    href={`tel:${entry.order.customer_phone}`}
                                                    className="inline-flex items-center gap-0.5 text-emerald-600 hover:underline"
                                                >
                                                    <PhoneCall className="size-3" />
                                                    Call
                                                </a>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            {[
                                                entry.order.wilaya_name,
                                                entry.order.commune_name,
                                            ]
                                                .filter(Boolean)
                                                .join(' / ') || '—'}
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            <div className="space-y-0.5">
                                                {entry.order.items.map(
                                                    (item) => (
                                                        <div key={item.id}>
                                                            <span className="font-medium text-foreground">
                                                                {item.quantity}x
                                                            </span>{' '}
                                                            {item.product_name}
                                                            {item.variant_name
                                                                ? ` (${item.variant_name})`
                                                                : ''}
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                <StatusBadge
                                                    label={entry.order.status}
                                                    tone={
                                                        entry.order.status ===
                                                        'cancelled'
                                                            ? 'destructive'
                                                            : 'success'
                                                    }
                                                />
                                                <StatusBadge
                                                    label={
                                                        entry.order
                                                            .fulfillment_status
                                                    }
                                                    tone="info"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-end font-semibold">
                                            <MoneyDisplay
                                                amountMinor={
                                                    entry.order.total_minor
                                                }
                                                currency={
                                                    entry.order.currency_code
                                                }
                                            />
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-end text-xs text-muted-foreground tabular-nums"
                                        >
                                            {new Date(
                                                entry.confirmed_at,
                                            ).toLocaleString()}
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

ConfirmationAgentConfirmed.layout = {
    breadcrumbs: [
        { title: 'Agent Portal', href: workspace() },
        { title: 'Confirmed Orders', href: confirmedRoute() },
    ],
};
