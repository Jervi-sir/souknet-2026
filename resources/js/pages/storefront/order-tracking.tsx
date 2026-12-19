import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Clock,
    Home,
    MapPin,
    Package,
    PackageCheck,
    Phone,
    ShoppingBag,
    Truck,
    User,
    UserPlus,
} from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import {
    auth as customerAuth,
    dashboard as customerDashboard,
} from '@/routes/customer';
import { index as marketplaceIndex } from '@/routes/marketplace';
import { home } from '@/routes/storefront';

type OrderTrackingProps = {
    store: { name: string; subdomain: string };
    order: {
        ulid: string;
        reference: string;
        source?: string;
        status: string;
        confirmation_status: string;
        fulfillment_status: string;
        delivery_status: string;
        customer_name: string;
        customer_phone_masked?: string;
        wilaya_name: string | null;
        commune_name?: string | null;
        delivery_type?: string | null;
        desk_name?: string | null;
        subtotal_minor: number;
        discount_minor?: number;
        delivery_fee_minor: number;
        total_minor: number;
        currency_code: string;
        created_at: string | null;
        shipment?: {
            tracking_number: string | null;
            carrier_name: string | null;
            status: string;
            delivered_at: string | null;
        } | null;
        items: Array<{
            id: number;
            product_name: string;
            variant_name: string;
            sku?: string | null;
            quantity: number;
            unit_price_minor?: number;
            line_total_minor: number;
            currency_code: string;
        }>;
        timeline?: Array<{
            id: number;
            event_type: string;
            summary: string;
            created_at: string | null;
        }>;
    };
};

type MilestoneState = 'done' | 'active' | 'pending' | 'issue';

function formatTimestamp(iso: string | null | undefined): string {
    if (!iso) {
        return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function buildMilestones(order: OrderTrackingProps['order']): Array<{
    key: string;
    label: string;
    detail: string;
    state: MilestoneState;
}> {
    const confirmState: MilestoneState =
        order.confirmation_status === 'confirmed'
            ? 'done'
            : order.confirmation_status === 'cancelled' ||
                order.confirmation_status === 'unreachable'
              ? 'issue'
              : 'active';

    const fulfillState: MilestoneState =
        order.fulfillment_status === 'ready_to_ship' ||
        order.fulfillment_status === 'dispatched'
            ? 'done'
            : order.fulfillment_status === 'packing'
              ? 'active'
              : confirmState === 'done'
                ? 'active'
                : 'pending';

    const deliveryState: MilestoneState =
        order.delivery_status === 'delivered'
            ? 'done'
            : order.delivery_status === 'failed' ||
                order.delivery_status === 'returned'
              ? 'issue'
              : order.delivery_status === 'in_transit' ||
                  order.delivery_status === 'out_for_delivery' ||
                  order.delivery_status === 'submitted'
                ? 'active'
                : 'pending';

    const completedState: MilestoneState =
        order.delivery_status === 'delivered'
            ? 'done'
            : order.status === 'cancelled'
              ? 'issue'
              : 'pending';

    return [
        {
            key: 'placed',
            label: 'Order Placed',
            detail: formatTimestamp(order.created_at) || 'Received by merchant',
            state: 'done',
        },
        {
            key: 'confirmation',
            label: 'Phone Confirmation',
            detail: `Status: ${order.confirmation_status.replaceAll('_', ' ')}`,
            state: confirmState,
        },
        {
            key: 'fulfillment',
            label: 'Fulfillment & Packing',
            detail: `Status: ${order.fulfillment_status.replaceAll('_', ' ')}`,
            state: fulfillState,
        },
        {
            key: 'delivery',
            label: 'Carrier Delivery',
            detail: order.shipment?.tracking_number
                ? `${order.shipment.carrier_name ?? 'Carrier'} · ${order.shipment.tracking_number}`
                : `Status: ${order.delivery_status.replaceAll('_', ' ')}`,
            state: deliveryState,
        },
        {
            key: 'completed',
            label: 'Delivered (COD Collected)',
            detail: order.shipment?.delivered_at
                ? formatTimestamp(order.shipment.delivered_at)
                : 'Pay in DZD upon receipt',
            state: completedState,
        },
    ];
}

export default function StorefrontOrderTracking({
    store,
    order,
}: OrderTrackingProps) {
    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.user);
    const backHref = store.subdomain
        ? home(store.subdomain).url
        : marketplaceIndex().url;

    const handleGoBack = () => {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            router.visit(isAuthenticated ? customerDashboard().url : backHref);
        }
    };

    const milestones = buildMilestones(order);
    const timelineEvents = order.timeline ?? [];

    return (
        <PublicLayout brandTitle={store.name} brandHref={backHref}>
            <Head title={`Order ${order.reference} — ${store.name}`} />
            <div className="space-y-6">
                {/* Breadcrumb / Go back */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <button
                        type="button"
                        onClick={handleGoBack}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        Go back
                    </button>
                    <span aria-hidden="true">/</span>
                    <span className="font-medium text-foreground">
                        {order.reference}
                    </span>
                </div>

                <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
                    {/* Left Column: Order, Customer & Products */}
                    <div className="space-y-3 lg:col-span-7">
                        {/* Order Header */}
                        <div className="rounded border border-border bg-card p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <CheckCircle2 className="size-6 shrink-0 text-success" />
                                    <div>
                                        <h1 className="text-xl font-semibold text-foreground">
                                            Order {order.reference}
                                        </h1>
                                        <p className="text-xs text-muted-foreground">
                                            Thank you, {order.customer_name}.
                                            {order.created_at && (
                                                <>
                                                    {' '}
                                                    Placed{' '}
                                                    {formatTimestamp(
                                                        order.created_at,
                                                    )}
                                                    .
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                {order.source && (
                                    <StatusBadge
                                        label={order.source}
                                        tone="neutral"
                                    />
                                )}
                            </div>

                            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                                <div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Order
                                    </div>
                                    <div className="mt-1">
                                        <StatusBadge
                                            label={order.status}
                                            tone="success"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Confirmation
                                    </div>
                                    <div className="mt-1">
                                        <StatusBadge
                                            label={order.confirmation_status}
                                            tone="info"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Fulfillment
                                    </div>
                                    <div className="mt-1">
                                        <StatusBadge
                                            label={order.fulfillment_status}
                                            tone="neutral"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="text-[11px] text-muted-foreground">
                                        Delivery
                                    </div>
                                    <div className="mt-1">
                                        <StatusBadge
                                            label={order.delivery_status}
                                            tone="neutral"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Customer & Delivery Details */}
                        <div className="rounded border border-border bg-card p-6">
                            <div className="flex items-center gap-2 border-b border-border pb-3 text-sm font-semibold text-foreground">
                                <User className="size-4 text-primary" />
                                Customer & Delivery
                            </div>
                            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                                <div className="space-y-1">
                                    <div className="text-xs text-muted-foreground">
                                        Recipient
                                    </div>
                                    <div className="font-medium text-foreground">
                                        {order.customer_name}
                                    </div>
                                    {order.customer_phone_masked && (
                                        <div
                                            dir="ltr"
                                            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                                        >
                                            <Phone className="size-3" />
                                            {order.customer_phone_masked}
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <div className="text-xs text-muted-foreground">
                                        Destination
                                    </div>
                                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                                        <MapPin className="size-3.5 text-muted-foreground" />
                                        {[order.wilaya_name, order.commune_name]
                                            .filter(Boolean)
                                            .join(' — ') || 'Algeria'}
                                    </div>
                                    {order.delivery_type && (
                                        <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                            {order.delivery_type === 'desk' ? (
                                                <Building2 className="size-3" />
                                            ) : (
                                                <Home className="size-3" />
                                            )}
                                            {order.delivery_type === 'desk'
                                                ? order.desk_name ||
                                                  'Stop Desk Pickup'
                                                : 'Home Delivery'}
                                        </div>
                                    )}
                                </div>

                                {order.shipment && (
                                    <div className="space-y-1 rounded border border-border bg-secondary/35 p-3 sm:col-span-2">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                                <Truck className="size-3.5 text-primary" />
                                                {order.shipment.carrier_name ??
                                                    'Carrier Shipment'}
                                            </span>
                                            <StatusBadge
                                                label={order.shipment.status}
                                                tone="info"
                                            />
                                        </div>
                                        {order.shipment.tracking_number && (
                                            <div className="text-xs text-muted-foreground">
                                                Tracking:{' '}
                                                <span
                                                    dir="ltr"
                                                    className="font-mono font-medium text-foreground"
                                                >
                                                    {
                                                        order.shipment
                                                            .tracking_number
                                                    }
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Products & Totals */}
                        <div className="rounded border border-border bg-card p-6">
                            <div className="flex items-center gap-2 border-b border-border pb-3 text-sm font-semibold text-foreground">
                                <ShoppingBag className="size-4 text-primary" />
                                Products ({order.items.length})
                            </div>
                            <div className="mt-4 divide-y divide-border text-sm">
                                {order.items.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="font-medium text-foreground">
                                                {item.product_name}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                {item.variant_name && (
                                                    <span>
                                                        {item.variant_name}
                                                    </span>
                                                )}
                                                {item.sku && (
                                                    <span
                                                        dir="ltr"
                                                        className="font-mono"
                                                    >
                                                        SKU: {item.sku}
                                                    </span>
                                                )}
                                                <span className="tabular-nums">
                                                    Qty: {item.quantity}
                                                </span>
                                                {item.unit_price_minor !==
                                                    undefined && (
                                                    <span>
                                                        ×{' '}
                                                        <MoneyDisplay
                                                            amountMinor={
                                                                item.unit_price_minor
                                                            }
                                                            currency={
                                                                item.currency_code
                                                            }
                                                        />
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="shrink-0 font-medium text-foreground">
                                            <MoneyDisplay
                                                amountMinor={
                                                    item.line_total_minor
                                                }
                                                currency={item.currency_code}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Subtotal</span>
                                    <MoneyDisplay
                                        amountMinor={order.subtotal_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Delivery Fee</span>
                                    <MoneyDisplay
                                        amountMinor={order.delivery_fee_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                                {(order.discount_minor ?? 0) > 0 && (
                                    <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                                        <span>Discount</span>
                                        <span>
                                            -
                                            <MoneyDisplay
                                                amountMinor={
                                                    order.discount_minor ?? 0
                                                }
                                                currency={order.currency_code}
                                            />
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm font-semibold text-foreground">
                                    <span>Total COD</span>
                                    <MoneyDisplay
                                        amountMinor={order.total_minor}
                                        currency={order.currency_code}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Customer Portal CTA */}
                        {!isAuthenticated ? (
                            <div className="rounded border border-primary/25 bg-card p-5">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                            <UserPlus className="size-4 text-primary" />
                                            Keep track of all your orders
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Create a customer account or sign in
                                            to save this order and follow live
                                            delivery updates in one place.
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        <Button size="sm" asChild>
                                            <Link
                                                href={
                                                    customerAuth({
                                                        query: {
                                                            mode: 'register',
                                                        },
                                                    }).url
                                                }
                                            >
                                                Create Account
                                            </Link>
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                        >
                                            <Link
                                                href={
                                                    customerAuth({
                                                        query: {
                                                            mode: 'login',
                                                        },
                                                    }).url
                                                }
                                            >
                                                Sign In
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded border border-border bg-secondary/40 p-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <PackageCheck className="size-4 text-primary" />
                                        This order is available in your customer
                                        portal.
                                    </div>
                                    <Button size="sm" variant="outline" asChild>
                                        <Link href={customerDashboard().url}>
                                            View My Orders
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        )}

                        <div>
                            <Button variant="outline" asChild>
                                <Link href={backHref}>
                                    {store.subdomain
                                        ? `Continue Shopping at ${store.name}`
                                        : 'Continue Shopping on Marketplace'}
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* Right Column: Tree-List Order Timeline */}
                    <aside className="space-y-5 rounded border border-border bg-card p-6 lg:sticky lg:top-20 lg:col-span-5">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <Package className="size-4 text-primary" />
                                Order Timeline
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Live progress
                            </span>
                        </div>

                        {/* Lifecycle Milestones Tree */}
                        <ol className="relative ms-2.5 space-y-5 border-s border-border ps-5">
                            {milestones.map((step) => {
                                const dotClass =
                                    step.state === 'done'
                                        ? 'border-emerald-500 bg-emerald-500'
                                        : step.state === 'active'
                                          ? 'border-primary bg-primary ring-4 ring-primary/15'
                                          : step.state === 'issue'
                                            ? 'border-destructive bg-destructive'
                                            : 'border-border bg-background';

                                return (
                                    <li key={step.key} className="relative">
                                        <span
                                            className={`absolute -start-[25px] top-1 size-2.5 rounded-full border-2 ${dotClass}`}
                                        />
                                        <div className="text-xs font-semibold text-foreground">
                                            {step.label}
                                        </div>
                                        <div className="mt-0.5 text-[11px] text-muted-foreground capitalize">
                                            {step.detail}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>

                        {/* Recorded Activity Tree */}
                        {timelineEvents.length > 0 && (
                            <div className="space-y-3 border-t border-border pt-4">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                    <Clock className="size-3.5 text-muted-foreground" />
                                    Activity Log
                                </div>
                                <ul className="relative ms-2.5 space-y-3 border-s border-dashed border-border ps-4">
                                    {timelineEvents.map((event) => (
                                        <li
                                            key={event.id}
                                            className="relative text-xs"
                                        >
                                            <span className="absolute -start-[21px] top-1.5 size-2 rounded-full bg-muted-foreground/50" />
                                            <div className="text-foreground">
                                                {event.summary}
                                            </div>
                                            {event.created_at && (
                                                <div className="mt-0.5 text-[11px] text-muted-foreground">
                                                    {formatTimestamp(
                                                        event.created_at,
                                                    )}
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </PublicLayout>
    );
}
