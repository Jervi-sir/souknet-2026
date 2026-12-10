import { Head, Link, useForm } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronRight,
    Plus,
    ShoppingBag,
    UserRound,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { Fragment, useState } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import { index, store } from '@/routes/dashboard/customers';
import { show as showOrder } from '@/routes/dashboard/orders';

type CustomerOrderRow = {
    ulid: string;
    reference: string;
    status: string;
    confirmation_status: string;
    fulfillment_status: string;
    total_minor: number;
    currency_code: string;
    store_name: string | null;
    items_count: number;
    created_at: string | null;
};

type CustomerRow = {
    ulid: string;
    full_name: string;
    phone: string;
    normalized_phone: string;
    email: string | null;
    wilaya: string | null;
    address_line: string | null;
    orders_count: number;
    total_spent_minor: number;
    orders: CustomerOrderRow[];
};

type WilayaOption = {
    id: number;
    label: string;
};

type CustomersIndexProps = {
    customers: CustomerRow[];
    wilayas: WilayaOption[];
    canCreate: boolean;
};

export default function CustomersIndex({
    customers,
    wilayas,
    canCreate,
}: CustomersIndexProps) {
    const [collapsedCustomers, setCollapsedCustomers] = useState<
        Record<string, boolean>
    >({});

    const toggleCustomer = (ulid: string) => {
        setCollapsedCustomers((prev) => ({
            ...prev,
            [ulid]: !prev[ulid],
        }));
    };

    const form = useForm({
        full_name: '',
        phone: '',
        wilaya_id: '',
        address_line: '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
        }));
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <>
            <Head title="Customers" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Customers"
                    description="Organization-isolated customer directory deduplicated by normalized Algerian phone number."
                />

                {canCreate && (
                    <SettingsCard
                        onSubmit={handleSubmit}
                        footer={
                            <Button type="submit" disabled={form.processing}>
                                <Plus className="me-1.5 size-4" />
                                {form.processing
                                    ? 'Saving...'
                                    : 'Save Customer'}
                            </Button>
                        }
                    >
                        <SettingsSection
                            title="Add Customer"
                            description="Register a customer profile deduplicated by normalized Algerian phone number."
                        >
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="full_name">Full Name</Label>
                                    <Input
                                        id="full_name"
                                        value={form.data.full_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'full_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Karim Benali"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.full_name}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Phone</Label>
                                    <Input
                                        id="phone"
                                        dir="ltr"
                                        value={form.data.phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="0550 12 34 56"
                                        required
                                    />
                                    <InputError message={form.errors.phone} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="wilaya_id">Wilaya</Label>
                                    <Select
                                        value={form.data.wilaya_id}
                                        onValueChange={(value) =>
                                            form.setData('wilaya_id', value)
                                        }
                                    >
                                        <SelectTrigger id="wilaya_id">
                                            <SelectValue placeholder="Select wilaya" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {wilayas.map((w) => (
                                                <SelectItem
                                                    key={w.id}
                                                    value={String(w.id)}
                                                >
                                                    {w.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </SettingsSection>
                    </SettingsCard>
                )}

                {customers.length === 0 ? (
                    <EmptyState
                        icon={UserRound}
                        title="No customers yet"
                        description="Customers are automatically created and deduplicated when orders are placed."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Name
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Phone
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Wilaya
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Address
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Orders
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total Spent
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {customers.map((customer) => {
                                    const isExpanded =
                                        customer.orders.length > 0 &&
                                        !collapsedCustomers[customer.ulid];

                                    return (
                                        <Fragment key={customer.ulid}>
                                            <tr
                                                className={
                                                    customer.orders.length > 0
                                                        ? 'cursor-pointer hover:bg-secondary/30'
                                                        : undefined
                                                }
                                                onClick={() => {
                                                    if (
                                                        customer.orders.length >
                                                        0
                                                    ) {
                                                        toggleCustomer(
                                                            customer.ulid,
                                                        );
                                                    }
                                                }}
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    <div className="flex items-center gap-2">
                                                        {customer.orders
                                                            .length > 0 ? (
                                                            isExpanded ? (
                                                                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                                                            ) : (
                                                                <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                                                            )
                                                        ) : (
                                                            <span className="size-4 shrink-0" />
                                                        )}
                                                        <span>
                                                            {customer.full_name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td
                                                    dir="ltr"
                                                    className="px-4 py-3 text-muted-foreground tabular-nums"
                                                >
                                                    {customer.normalized_phone}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {customer.wilaya ?? '—'}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {customer.address_line ??
                                                        '—'}
                                                </td>
                                                <td className="px-4 py-3 text-end tabular-nums">
                                                    {customer.orders_count}
                                                </td>
                                                <td className="px-4 py-3 text-end font-medium">
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            customer.total_spent_minor
                                                        }
                                                        currency="DZD"
                                                    />
                                                </td>
                                            </tr>

                                            {isExpanded && (
                                                <tr className="bg-secondary/20">
                                                    <td
                                                        colSpan={6}
                                                        className="px-6 py-3"
                                                    >
                                                        <div className="space-y-2">
                                                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                                                <ShoppingBag className="size-3.5" />
                                                                Orders by{' '}
                                                                {
                                                                    customer.full_name
                                                                }
                                                            </div>
                                                            <div className="divide-y divide-border rounded border border-border bg-card">
                                                                {customer.orders.map(
                                                                    (order) => (
                                                                        <div
                                                                            key={
                                                                                order.ulid
                                                                            }
                                                                            className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-xs"
                                                                        >
                                                                            <div className="flex flex-wrap items-center gap-2.5">
                                                                                <Link
                                                                                    href={
                                                                                        showOrder(
                                                                                            order.ulid,
                                                                                        )
                                                                                            .url
                                                                                    }
                                                                                    className="font-semibold text-foreground hover:underline"
                                                                                >
                                                                                    {
                                                                                        order.reference
                                                                                    }
                                                                                </Link>
                                                                                {order.store_name && (
                                                                                    <span className="text-muted-foreground">
                                                                                        {
                                                                                            order.store_name
                                                                                        }
                                                                                    </span>
                                                                                )}
                                                                                <span className="text-muted-foreground">
                                                                                    {
                                                                                        order.items_count
                                                                                    }{' '}
                                                                                    {order.items_count ===
                                                                                    1
                                                                                        ? 'item'
                                                                                        : 'items'}
                                                                                </span>
                                                                            </div>
                                                                            <div className="flex flex-wrap items-center gap-2.5">
                                                                                <StatusBadge
                                                                                    label={
                                                                                        order.status
                                                                                    }
                                                                                    tone={
                                                                                        order.status ===
                                                                                        'cancelled'
                                                                                            ? 'destructive'
                                                                                            : 'success'
                                                                                    }
                                                                                />
                                                                                <StatusBadge
                                                                                    label={
                                                                                        order.fulfillment_status
                                                                                    }
                                                                                    tone="info"
                                                                                />
                                                                                <span className="font-semibold text-foreground">
                                                                                    <MoneyDisplay
                                                                                        amountMinor={
                                                                                            order.total_minor
                                                                                        }
                                                                                        currency={
                                                                                            order.currency_code
                                                                                        }
                                                                                    />
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

CustomersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Customers', href: index() },
    ],
};
