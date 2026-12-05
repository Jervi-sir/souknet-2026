import { Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import { index as marketplaceIndex } from '@/routes/marketplace';
import { home } from '@/routes/storefront';

type OrderTrackingProps = {
    store: { name: string; subdomain: string };
    order: {
        ulid: string;
        reference: string;
        status: string;
        confirmation_status: string;
        fulfillment_status: string;
        delivery_status: string;
        customer_name: string;
        wilaya_name: string | null;
        subtotal_minor: number;
        delivery_fee_minor: number;
        total_minor: number;
        currency_code: string;
        created_at: string | null;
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

export default function StorefrontOrderTracking({
    store,
    order,
}: OrderTrackingProps) {
    const backHref = store.subdomain
        ? home(store.subdomain).url
        : marketplaceIndex().url;

    return (
        <PublicLayout brandTitle={store.name} brandHref={backHref}>
            <Head title={`Order ${order.reference} — ${store.name}`} />
            <div className="mx-auto max-w-2xl space-y-6">
                <div className="rounded border border-border bg-card p-6">
                    <div className="flex items-center gap-3">
                        <CheckCircle2 className="size-6 text-success" />
                        <div>
                            <h1 className="text-xl font-semibold text-foreground">
                                Order {order.reference}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Thank you, {order.customer_name}. Bookmark this
                                page to track your delivery status.
                            </p>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                        <div>
                            <div className="text-xs text-muted-foreground">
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
                            <div className="text-xs text-muted-foreground">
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
                            <div className="text-xs text-muted-foreground">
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

                    <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                        {order.items.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-center justify-between"
                            >
                                <span>
                                    <span className="font-medium tabular-nums">
                                        {item.quantity}×
                                    </span>{' '}
                                    {item.product_name}
                                </span>
                                <MoneyDisplay
                                    amountMinor={item.line_total_minor}
                                    currency={item.currency_code}
                                />
                            </div>
                        ))}
                        <div className="flex items-center justify-between border-t border-border pt-3 font-semibold text-foreground">
                            <span>Total COD</span>
                            <MoneyDisplay
                                amountMinor={order.total_minor}
                                currency={order.currency_code}
                            />
                        </div>
                    </div>
                </div>

                <div className="text-center">
                    <Button variant="outline" asChild>
                        <Link href={backHref}>
                            {store.subdomain
                                ? `Continue Shopping at ${store.name}`
                                : 'Continue Shopping on Marketplace'}
                        </Link>
                    </Button>
                </div>
            </div>
        </PublicLayout>
    );
}
