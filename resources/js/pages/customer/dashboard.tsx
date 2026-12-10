import { Head, Link, useForm } from '@inertiajs/react';
import {
    Banknote,
    CheckCircle2,
    ExternalLink,
    PackageCheck,
    Save,
    ShoppingBag,
    ShoppingCart,
    Store,
    Truck,
} from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard as customerDashboard } from '@/routes/customer';
import { update as updateCustomerProfile } from '@/routes/customer/profile';
import { index as directoryIndex } from '@/routes/directory';
import { index as marketplaceIndex } from '@/routes/marketplace';

type CustomerOrder = {
    ulid: string;
    reference: string;
    source: string;
    organization_name: string;
    store_name: string | null;
    store_subdomain: string | null;
    status: string;
    confirmation_status: string;
    fulfillment_status: string;
    delivery_status: string;
    tracking_number: string | null;
    wilaya_name: string | null;
    commune_name: string | null;
    total_minor: number;
    currency_code: string;
    created_at: string | null;
    track_url: string;
    items: Array<{
        id: number;
        product_name: string;
        variant_name: string;
        quantity: number;
        line_total_minor: number;
        currency_code: string;
    }>;
};

type CustomerDashboardProps = {
    customer: {
        name: string;
        email: string;
        phone: string | null;
        normalized_phone: string | null;
    };
    stats: {
        total_orders: number;
        in_progress_orders: number;
        delivered_orders: number;
        total_spent_minor: number;
    };
    orders: CustomerOrder[];
};

export default function CustomerDashboard({
    customer,
    stats,
    orders,
}: CustomerDashboardProps) {
    const profileForm = useForm({
        name: customer.name,
        phone: customer.phone ?? '',
    });

    const handleProfileSave = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        profileForm.patch(updateCustomerProfile().url, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="My Orders" />
            <div className="flex flex-1 flex-col gap-4">
                <PageHeader
                    title={`Welcome, ${customer.name}`}
                    description="Track your COD orders across Souknet storefronts, Marketplace, and Business Directory."
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={directoryIndex().url}>
                                    <Store className="me-1.5 size-4" />
                                    Directory
                                </Link>
                            </Button>
                            <Button size="sm" asChild>
                                <Link href={marketplaceIndex().url}>
                                    <ShoppingCart className="me-1.5 size-4" />
                                    Marketplace
                                </Link>
                            </Button>
                        </div>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Total Orders</span>
                            <ShoppingBag className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.total_orders}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>In Progress</span>
                            <Truck className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.in_progress_orders}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Delivered</span>
                            <CheckCircle2 className="size-4 text-emerald-600" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.delivered_orders}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Total Spent (COD)</span>
                            <Banknote className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold">
                            <MoneyDisplay
                                amountMinor={stats.total_spent_minor}
                                currency="DZD"
                            />
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handleProfileSave}
                    className="flex flex-wrap items-end gap-3 rounded border border-border bg-card p-4"
                >
                    <div className="min-w-[180px] flex-1 space-y-1">
                        <Label htmlFor="cust-name" className="text-xs">
                            Your Name
                        </Label>
                        <Input
                            id="cust-name"
                            value={profileForm.data.name}
                            onChange={(e) =>
                                profileForm.setData('name', e.target.value)
                            }
                            required
                        />
                        <InputError message={profileForm.errors.name} />
                    </div>
                    <div className="min-w-[200px] flex-1 space-y-1">
                        <Label htmlFor="cust-phone" className="text-xs">
                            Phone Number (matches your COD orders)
                        </Label>
                        <Input
                            id="cust-phone"
                            dir="ltr"
                            value={profileForm.data.phone}
                            onChange={(e) =>
                                profileForm.setData('phone', e.target.value)
                            }
                            placeholder="0550 12 34 56"
                            required
                        />
                        <InputError message={profileForm.errors.phone} />
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        disabled={profileForm.processing}
                    >
                        <Save className="me-1.5 size-4" />
                        {profileForm.processing ? 'Saving...' : 'Update Phone'}
                    </Button>
                </form>

                {orders.length === 0 ? (
                    <EmptyState
                        icon={PackageCheck}
                        title="No orders found for your account"
                        description="Orders placed with your phone number or email on any Souknet store, Marketplace, or Directory listing will appear here."
                        action={
                            <Button size="sm" asChild>
                                <Link href={marketplaceIndex().url}>
                                    <ShoppingCart className="me-1.5 size-4" />
                                    Browse Marketplace
                                </Link>
                            </Button>
                        }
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
                                        Items
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Delivery
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total COD
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Track
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {orders.map((order) => (
                                    <tr key={order.ulid}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-foreground">
                                                {order.reference}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {order.store_name ??
                                                    order.organization_name}{' '}
                                                · {order.source}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-muted-foreground">
                                            <div className="space-y-0.5">
                                                {order.items.map((item) => (
                                                    <div key={item.id}>
                                                        <span className="font-medium text-foreground">
                                                            {item.quantity}x
                                                        </span>{' '}
                                                        {item.product_name}
                                                        {item.variant_name
                                                            ? ` (${item.variant_name})`
                                                            : ''}
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                <StatusBadge
                                                    label={order.status}
                                                    tone={
                                                        order.status ===
                                                        'cancelled'
                                                            ? 'destructive'
                                                            : 'success'
                                                    }
                                                />
                                                <StatusBadge
                                                    label={
                                                        order.confirmation_status
                                                    }
                                                    tone="neutral"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <StatusBadge
                                                label={order.delivery_status}
                                                tone="info"
                                            />
                                            {order.tracking_number && (
                                                <div
                                                    dir="ltr"
                                                    className="mt-1 font-mono text-[11px] text-muted-foreground"
                                                >
                                                    {order.tracking_number}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-end font-semibold">
                                            <MoneyDisplay
                                                amountMinor={order.total_minor}
                                                currency={order.currency_code}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                asChild
                                            >
                                                <Link href={order.track_url}>
                                                    <ExternalLink className="me-1 size-3.5" />
                                                    Track
                                                </Link>
                                            </Button>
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

CustomerDashboard.layout = {
    breadcrumbs: [
        { title: 'Customer Portal', href: customerDashboard() },
        { title: 'My Orders', href: customerDashboard() },
    ],
};
