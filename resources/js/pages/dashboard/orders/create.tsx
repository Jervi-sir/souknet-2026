import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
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
import { create, index, store } from '@/routes/dashboard/orders';

type StoreOption = { id: number; name: string };
type VariantOption = {
    id: number;
    label: string;
    sku: string | null;
    price_minor: number;
    currency_code: string;
    available_qty: number;
};
type WilayaOption = { id: number; label: string };

type OrdersCreateProps = {
    stores: StoreOption[];
    variants: VariantOption[];
    wilayas: WilayaOption[];
};

export default function OrdersCreate({
    stores,
    variants,
    wilayas,
}: OrdersCreateProps) {
    const form = useForm({
        store_id: '',
        customer_name: '',
        customer_phone: '',
        wilaya_id: '',
        delivery_address: '',
        delivery_fee_dzd: '600',
        product_variant_id: variants[0] ? String(variants[0].id) : '',
        quantity: '1',
        notes: '',
    });

    const selectedVariant = variants.find(
        (v) => String(v.id) === form.data.product_variant_id,
    );
    const qty = Math.max(1, Number.parseInt(form.data.quantity || '1', 10));
    const deliveryMinor = Math.max(
        0,
        Math.round(Number.parseFloat(form.data.delivery_fee_dzd || '0') * 100),
    );
    const estimatedTotalMinor =
        (selectedVariant?.price_minor ?? 0) * qty + deliveryMinor;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            store_id: data.store_id ? Number(data.store_id) : null,
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
            delivery_address: data.delivery_address || null,
            delivery_fee_minor: deliveryMinor,
            notes: data.notes || null,
            items: [
                {
                    product_variant_id: Number(data.product_variant_id),
                    quantity: qty,
                },
            ],
        }));

        form.post(store().url);
    };

    return (
        <>
            <Head title="New Order" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Create Manual Order"
                    description="Prices and totals are calculated authoritatively on the backend and stock is reserved atomically."
                />

                <form
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-5 rounded border border-border bg-card p-6"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="customer_name">Customer Name</Label>
                            <Input
                                id="customer_name"
                                value={form.data.customer_name}
                                onChange={(e) =>
                                    form.setData(
                                        'customer_name',
                                        e.target.value,
                                    )
                                }
                                required
                            />
                            <InputError message={form.errors.customer_name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="customer_phone">
                                Customer Phone
                            </Label>
                            <Input
                                id="customer_phone"
                                dir="ltr"
                                value={form.data.customer_phone}
                                onChange={(e) =>
                                    form.setData(
                                        'customer_phone',
                                        e.target.value,
                                    )
                                }
                                placeholder="0550 12 34 56"
                                required
                            />
                            <InputError message={form.errors.customer_phone} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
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

                        {stores.length > 0 && (
                            <div className="space-y-1.5">
                                <Label htmlFor="store_id">
                                    Store (optional)
                                </Label>
                                <Select
                                    value={form.data.store_id}
                                    onValueChange={(value) =>
                                        form.setData('store_id', value)
                                    }
                                >
                                    <SelectTrigger id="store_id">
                                        <SelectValue placeholder="Direct / No store" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {stores.map((s) => (
                                            <SelectItem
                                                key={s.id}
                                                value={String(s.id)}
                                            >
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="delivery_address">
                            Delivery Address
                        </Label>
                        <Input
                            id="delivery_address"
                            value={form.data.delivery_address}
                            onChange={(e) =>
                                form.setData('delivery_address', e.target.value)
                            }
                            placeholder="Street, neighborhood..."
                        />
                    </div>

                    <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="product_variant_id">
                                Product Variant
                            </Label>
                            <Select
                                value={form.data.product_variant_id}
                                onValueChange={(value) =>
                                    form.setData('product_variant_id', value)
                                }
                            >
                                <SelectTrigger id="product_variant_id">
                                    <SelectValue placeholder="Select product" />
                                </SelectTrigger>
                                <SelectContent>
                                    {variants.map((v) => (
                                        <SelectItem
                                            key={v.id}
                                            value={String(v.id)}
                                        >
                                            {v.label} (avail: {v.available_qty})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError
                                message={
                                    (form.errors as Record<string, string>)
                                        .items
                                }
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="quantity">Quantity</Label>
                            <Input
                                id="quantity"
                                type="number"
                                min="1"
                                dir="ltr"
                                value={form.data.quantity}
                                onChange={(e) =>
                                    form.setData('quantity', e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="delivery_fee_dzd">
                                Delivery Fee (DZD)
                            </Label>
                            <Input
                                id="delivery_fee_dzd"
                                type="number"
                                min="0"
                                dir="ltr"
                                value={form.data.delivery_fee_dzd}
                                onChange={(e) =>
                                    form.setData(
                                        'delivery_fee_dzd',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                        <div className="flex flex-col justify-end text-end">
                            <span className="text-xs text-muted-foreground">
                                Estimated COD Total
                            </span>
                            <span className="text-lg font-semibold text-foreground">
                                <MoneyDisplay
                                    amountMinor={estimatedTotalMinor}
                                />
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-end border-t border-border pt-4">
                        <Button
                            type="submit"
                            disabled={form.processing || variants.length === 0}
                        >
                            {form.processing
                                ? 'Creating Order...'
                                : 'Create COD Order'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

OrdersCreate.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Orders', href: index() },
        { title: 'New Order', href: create() },
    ],
};
