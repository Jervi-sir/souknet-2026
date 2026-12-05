import { Head, Link } from '@inertiajs/react';
import { Plus, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { create, index, show } from '@/routes/dashboard/orders';

type OrderRow = {
    ulid: string;
    reference: string;
    source: string;
    status: string;
    confirmation_status: string;
    fulfillment_status: string;
    delivery_status: string;
    customer_name: string;
    customer_phone: string;
    wilaya_name: string | null;
    total_minor: number;
    currency_code: string;
    created_at: string | null;
};

type OrdersIndexProps = {
    orders: OrderRow[];
    canCreate: boolean;
};

function orderTone(status: string) {
    if (status === 'completed' || status === 'accepted') return 'success';
    if (status === 'cancelled') return 'destructive';
    return 'warning';
}

export default function OrdersIndex({ orders, canCreate }: OrdersIndexProps) {
    return (
        <>
            <Head title="Orders" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Orders"
                    description="Central COD order management with separated commercial, confirmation, fulfillment, and delivery lifecycles."
                    actions={
                        canCreate ? (
                            <Button asChild size="sm">
                                <Link href={create().url}>
                                    <Plus className="me-1.5 size-4" />
                                    New Order
                                </Link>
                            </Button>
                        ) : null
                    }
                />

                {orders.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="No orders yet"
                        description="Create a manual COD order or connect a storefront to start receiving orders."
                        action={
                            canCreate ? (
                                <Button asChild>
                                    <Link href={create().url}>
                                        <Plus className="me-1.5 size-4" />
                                        Create Order
                                    </Link>
                                </Button>
                            ) : null
                        }
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Reference
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Fulfillment
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {orders.map((order) => (
                                    <tr
                                        key={order.ulid}
                                        className="hover:bg-secondary/30"
                                    >
                                        <td className="px-4 py-3">
                                            <Link
                                                href={show(order.ulid).url}
                                                dir="ltr"
                                                className="font-medium text-primary hover:underline"
                                            >
                                                {order.reference}
                                            </Link>
                                            <div className="text-xs text-muted-foreground">
                                                {order.source}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {order.customer_name}
                                            </div>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground tabular-nums"
                                            >
                                                {order.customer_phone}
                                                {order.wilaya_name
                                                    ? ` · ${order.wilaya_name}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={order.status}
                                                tone={orderTone(order.status)}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={order.fulfillment_status}
                                                tone={
                                                    order.fulfillment_status ===
                                                    'fulfilled'
                                                        ? 'success'
                                                        : 'info'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end font-medium">
                                            <MoneyDisplay
                                                amountMinor={order.total_minor}
                                                currency={order.currency_code}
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

OrdersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Orders', href: index() },
    ],
};
