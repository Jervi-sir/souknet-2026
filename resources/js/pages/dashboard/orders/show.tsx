import { Head, router } from '@inertiajs/react';
import { Clock, PackageCheck, XCircle } from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { cancel, fulfillment, index } from '@/routes/dashboard/orders';

type OrderDetailProps = {
    order: {
        ulid: string;
        reference: string;
        source: string;
        store_name: string | null;
        status: string;
        confirmation_status: string;
        fulfillment_status: string;
        delivery_status: string;
        payment_status: string;
        customer_name: string;
        customer_phone: string;
        customer_email: string | null;
        wilaya_name: string | null;
        commune_name: string | null;
        delivery_address: string | null;
        subtotal_minor: number;
        discount_minor: number;
        delivery_fee_minor: number;
        total_minor: number;
        currency_code: string;
        notes: string | null;
        created_at: string | null;
        items: Array<{
            id: number;
            product_name: string;
            variant_name: string;
            sku: string | null;
            unit_price_minor: number;
            quantity: number;
            line_total_minor: number;
            currency_code: string;
        }>;
        timeline: Array<{
            id: number;
            event_type: string;
            summary: string;
            actor_name: string;
            created_at: string;
        }>;
    };
    canCancel: boolean;
    canFulfill: boolean;
};

export default function OrderShow({
    order,
    canCancel,
    canFulfill,
}: OrderDetailProps) {
    const handleFulfillment = (nextStatus: string) => {
        router.patch(
            fulfillment(order.ulid).url,
            { fulfillment_status: nextStatus },
            { preserveScroll: true },
        );
    };

    const handleCancel = () => {
        router.post(
            cancel(order.ulid).url,
            { reason: 'Cancelled by merchant' },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={order.reference} />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={order.reference}
                    description={`Source: ${order.source}${order.store_name ? ` · Store: ${order.store_name}` : ''}`}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {canFulfill &&
                                order.status === 'accepted' &&
                                order.fulfillment_status !== 'fulfilled' && (
                                    <Button
                                        size="sm"
                                        onClick={() =>
                                            handleFulfillment('fulfilled')
                                        }
                                    >
                                        <PackageCheck className="me-1.5 size-4" />
                                        Mark Dispatched
                                    </Button>
                                )}
                            {canCancel &&
                                order.status !== 'cancelled' &&
                                order.status !== 'completed' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleCancel}
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <XCircle className="me-1.5 size-4" />
                                        Cancel Order
                                    </Button>
                                )}
                        </div>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Commercial
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.status}
                                tone={
                                    order.status === 'cancelled'
                                        ? 'destructive'
                                        : 'success'
                                }
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Confirmation
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.confirmation_status}
                                tone="neutral"
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Fulfillment
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.fulfillment_status}
                                tone={
                                    order.fulfillment_status === 'fulfilled'
                                        ? 'success'
                                        : 'info'
                                }
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Delivery
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.delivery_status}
                                tone="neutral"
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Payment (COD)
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.payment_status}
                                tone="warning"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <div className="overflow-x-auto rounded border border-border bg-card">
                            <table className="w-full border-collapse text-start text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                        <th className="px-4 py-3 text-start">
                                            Item (Snapshot)
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Unit Price
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Qty
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Line Total
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {order.items.map((item) => (
                                        <tr key={item.id}>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-foreground">
                                                    {item.product_name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {item.variant_name}
                                                    {item.sku
                                                        ? ` · ${item.sku}`
                                                        : ''}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-end">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        item.unit_price_minor
                                                    }
                                                    currency={
                                                        item.currency_code
                                                    }
                                                />
                                            </td>
                                            <td className="px-4 py-3 text-end tabular-nums">
                                                {item.quantity}
                                            </td>
                                            <td className="px-4 py-3 text-end font-medium">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        item.line_total_minor
                                                    }
                                                    currency={
                                                        item.currency_code
                                                    }
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="space-y-1 border-t border-border bg-secondary/20 p-4 text-sm">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Subtotal</span>
                                    <MoneyDisplay
                                        amountMinor={order.subtotal_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Delivery Fee</span>
                                    <MoneyDisplay
                                        amountMinor={order.delivery_fee_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                                <div className="flex justify-between border-t border-border pt-2 font-semibold text-foreground">
                                    <span>Total COD</span>
                                    <MoneyDisplay
                                        amountMinor={order.total_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded border border-border bg-card p-5">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <Clock className="size-4 text-muted-foreground" />
                                Operational Timeline
                            </h2>
                            <ol className="mt-4 space-y-3 border-s border-border ps-4">
                                {order.timeline.map((event) => (
                                    <li key={event.id} className="text-sm">
                                        <div className="font-medium text-foreground">
                                            {event.summary}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {event.actor_name} ·{' '}
                                            <span dir="ltr">
                                                {event.created_at}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded border border-border bg-card p-5 text-sm">
                            <h2 className="font-semibold text-foreground">
                                Customer Snapshot
                            </h2>
                            <dl className="mt-3 space-y-2">
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        Name
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {order.customer_name}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        Phone
                                    </dt>
                                    <dd
                                        dir="ltr"
                                        className="font-medium text-foreground tabular-nums"
                                    >
                                        {order.customer_phone}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        Location
                                    </dt>
                                    <dd className="text-foreground">
                                        {[order.wilaya_name, order.commune_name]
                                            .filter(Boolean)
                                            .join(' / ') || '—'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">
                                        Address
                                    </dt>
                                    <dd className="text-foreground">
                                        {order.delivery_address ?? '—'}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

OrderShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Orders', href: index() },
        { title: 'Details', href: '#' },
    ],
};
