import { Head, useForm } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    Home,
    MapPin,
    Plus,
    ShoppingBag,
    Trash2,
    User,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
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

type WilayaOption = {
    id: number;
    code: string;
    label: string;
    home_fee_minor: number;
    desk_fee_minor: number;
    desks: string[];
};

type CommuneOption = {
    id: number;
    wilaya_id: number;
    label: string;
};

type OrdersCreateProps = {
    stores: StoreOption[];
    variants: VariantOption[];
    wilayas: WilayaOption[];
    communes: CommuneOption[];
};

type OrderLineDraft = {
    product_variant_id: string;
    quantity: number;
};

export default function OrdersCreate({
    stores,
    variants,
    wilayas,
    communes,
}: OrdersCreateProps) {
    const defaultWilaya = wilayas.find((w) => w.code === '16') ?? wilayas[0];
    const defaultCommunes = defaultWilaya
        ? communes.filter((c) => c.wilaya_id === defaultWilaya.id)
        : [];

    const [lines, setLines] = useState<OrderLineDraft[]>(() =>
        variants[0]
            ? [{ product_variant_id: String(variants[0].id), quantity: 1 }]
            : [],
    );

    const form = useForm({
        store_id: '',
        customer_name: '',
        customer_phone: '',
        wilaya_id: defaultWilaya ? String(defaultWilaya.id) : '',
        commune_id: defaultCommunes[0] ? String(defaultCommunes[0].id) : '',
        delivery_type: 'home' as 'home' | 'desk',
        desk_name: defaultWilaya?.desks[0] ?? '',
        delivery_address: '',
        delivery_fee_dzd: defaultWilaya
            ? String(Math.round(defaultWilaya.home_fee_minor / 100))
            : '600',
        notes: '',
    });

    const selectedWilaya = wilayas.find(
        (w) => String(w.id) === form.data.wilaya_id,
    );
    const filteredCommunes = communes.filter(
        (c) => String(c.wilaya_id) === form.data.wilaya_id,
    );
    const selectedCommune = filteredCommunes.find(
        (c) => String(c.id) === form.data.commune_id,
    );

    const handleWilayaChange = (nextWilayaId: string) => {
        const nextWilaya = wilayas.find((w) => String(w.id) === nextWilayaId);
        const nextCommunes = communes.filter(
            (c) => String(c.wilaya_id) === nextWilayaId,
        );
        const feeMinor = nextWilaya
            ? form.data.delivery_type === 'desk'
                ? nextWilaya.desk_fee_minor
                : nextWilaya.home_fee_minor
            : 0;

        form.setData((data) => ({
            ...data,
            wilaya_id: nextWilayaId,
            commune_id: nextCommunes[0] ? String(nextCommunes[0].id) : '',
            desk_name: nextWilaya?.desks[0] ?? '',
            delivery_fee_dzd: String(Math.round(feeMinor / 100)),
        }));
    };

    const handleDeliveryTypeChange = (nextType: 'home' | 'desk') => {
        const feeMinor = selectedWilaya
            ? nextType === 'desk'
                ? selectedWilaya.desk_fee_minor
                : selectedWilaya.home_fee_minor
            : 0;

        form.setData((data) => ({
            ...data,
            delivery_type: nextType,
            desk_name: data.desk_name || selectedWilaya?.desks[0] || '',
            delivery_fee_dzd: String(Math.round(feeMinor / 100)),
        }));
    };

    const resolvedLines = lines.map((line) => {
        const variant = variants.find(
            (v) => String(v.id) === line.product_variant_id,
        );
        const lineTotalMinor = (variant?.price_minor ?? 0) * line.quantity;
        return {
            ...line,
            variant,
            lineTotalMinor,
        };
    });

    const subtotalMinor = resolvedLines.reduce(
        (sum, l) => sum + l.lineTotalMinor,
        0,
    );
    const parsedDeliveryDzd = Number.parseFloat(
        form.data.delivery_fee_dzd || '0',
    );
    const deliveryMinor = Number.isNaN(parsedDeliveryDzd)
        ? 0
        : Math.max(0, Math.round(parsedDeliveryDzd * 100));
    const estimatedTotalMinor = subtotalMinor + deliveryMinor;
    const currencyCode = resolvedLines[0]?.variant?.currency_code ?? 'DZD';

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (lines.length === 0) {
            return;
        }

        form.transform((data) => ({
            store_id: data.store_id ? Number(data.store_id) : null,
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
            commune_id: data.commune_id ? Number(data.commune_id) : null,
            delivery_type: data.delivery_type,
            desk_name: data.delivery_type === 'desk' ? data.desk_name : null,
            delivery_address:
                data.delivery_type === 'home'
                    ? data.delivery_address || null
                    : null,
            delivery_fee_minor: deliveryMinor,
            notes: data.notes || null,
            items: lines.map((line) => ({
                product_variant_id: Number(line.product_variant_id),
                quantity: Math.max(1, line.quantity),
            })),
        }));

        form.post(store().url);
    };

    return (
        <>
            <Head title="New Order" />
            <div className="flex flex-1 flex-col gap-5">
                <PageHeader
                    title="Create Manual Order"
                    description="Select products, delivery location, and review the live COD verdict before creating."
                />

                <form
                    onSubmit={handleSubmit}
                    className="grid gap-6 lg:grid-cols-12 lg:items-start"
                >
                    {/* Left Column: Customer, Location & Products */}
                    <div className="space-y-5 lg:col-span-7">
                        {/* Customer & Store */}
                        <div className="space-y-4 rounded border border-border bg-card p-5">
                            <div className="flex items-center gap-2 border-b border-border pb-2.5 text-sm font-semibold text-foreground">
                                <User className="size-4 text-primary" />
                                Customer & Channel
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="customer_name">
                                        Customer Name
                                    </Label>
                                    <Input
                                        id="customer_name"
                                        value={form.data.customer_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'customer_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Karim Benali"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.customer_name}
                                    />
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
                                    <InputError
                                        message={form.errors.customer_phone}
                                    />
                                </div>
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

                        {/* Products Selection */}
                        <div className="space-y-4 rounded border border-border bg-card p-5">
                            <div className="flex items-center justify-between border-b border-border pb-2.5">
                                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <ShoppingBag className="size-4 text-primary" />
                                    Products ({lines.length})
                                </span>
                                {variants.length > 0 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2.5 text-xs"
                                        onClick={() => {
                                            if (!variants[0]) {
                                                return;
                                            }
                                            setLines((prev) => [
                                                ...prev,
                                                {
                                                    product_variant_id: String(
                                                        variants[0].id,
                                                    ),
                                                    quantity: 1,
                                                },
                                            ]);
                                        }}
                                    >
                                        <Plus className="me-1 size-3.5" />
                                        Add Product
                                    </Button>
                                )}
                            </div>

                            {variants.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    No active product variants found. Create a
                                    product first.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {lines.map((line, idx) => (
                                        <div
                                            key={`${idx}-${line.product_variant_id}`}
                                            className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
                                        >
                                            <Select
                                                value={line.product_variant_id}
                                                onValueChange={(value) =>
                                                    setLines((prev) =>
                                                        prev.map((row, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...row,
                                                                      product_variant_id:
                                                                          value,
                                                                  }
                                                                : row,
                                                        ),
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="h-9 min-w-0 flex-1 text-xs">
                                                    <SelectValue placeholder="Select product" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {variants.map((v) => (
                                                        <SelectItem
                                                            key={v.id}
                                                            value={String(v.id)}
                                                        >
                                                            {v.label} ·{' '}
                                                            {(
                                                                v.price_minor /
                                                                100
                                                            ).toLocaleString()}{' '}
                                                            {v.currency_code}{' '}
                                                            (avail:{' '}
                                                            {v.available_qty})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>

                                            <Input
                                                type="number"
                                                min={1}
                                                max={1000}
                                                dir="ltr"
                                                className="h-9 w-20 text-xs tabular-nums"
                                                value={line.quantity}
                                                onChange={(e) => {
                                                    const parsed =
                                                        Number.parseInt(
                                                            e.target.value ||
                                                                '1',
                                                            10,
                                                        );
                                                    const nextQty =
                                                        Number.isNaN(parsed)
                                                            ? 1
                                                            : Math.max(
                                                                  1,
                                                                  Math.min(
                                                                      1000,
                                                                      parsed,
                                                                  ),
                                                              );
                                                    setLines((prev) =>
                                                        prev.map((row, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...row,
                                                                      quantity:
                                                                          nextQty,
                                                                  }
                                                                : row,
                                                        ),
                                                    );
                                                }}
                                            />

                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive"
                                                disabled={lines.length <= 1}
                                                onClick={() =>
                                                    setLines((prev) =>
                                                        prev.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                    )
                                                }
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <InputError
                                message={
                                    (form.errors as Record<string, string>)
                                        .items
                                }
                            />
                        </div>
                        {/* Delivery & Location */}
                        <div className="space-y-4 rounded border border-border bg-card p-5">
                            <div className="flex items-center gap-2 border-b border-border pb-2.5 text-sm font-semibold text-foreground">
                                <MapPin className="size-4 text-primary" />
                                Delivery & Location
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDeliveryTypeChange('home')
                                    }
                                    className={`flex items-center justify-between rounded border px-3 py-2.5 text-xs transition-colors ${
                                        form.data.delivery_type === 'home'
                                            ? 'border-primary bg-accent text-foreground'
                                            : 'border-border bg-background text-muted-foreground'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-1.5 font-medium">
                                        <Home className="size-3.5" />
                                        Home Delivery
                                    </span>
                                    {selectedWilaya && (
                                        <MoneyDisplay
                                            amountMinor={
                                                selectedWilaya.home_fee_minor
                                            }
                                            currency={currencyCode}
                                        />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDeliveryTypeChange('desk')
                                    }
                                    className={`flex items-center justify-between rounded border px-3 py-2.5 text-xs transition-colors ${
                                        form.data.delivery_type === 'desk'
                                            ? 'border-primary bg-accent text-foreground'
                                            : 'border-border bg-background text-muted-foreground'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-1.5 font-medium">
                                        <Building2 className="size-3.5" />
                                        Stop Desk
                                    </span>
                                    {selectedWilaya && (
                                        <MoneyDisplay
                                            amountMinor={
                                                selectedWilaya.desk_fee_minor
                                            }
                                            currency={currencyCode}
                                        />
                                    )}
                                </button>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="wilaya_id">Wilaya</Label>
                                    <Select
                                        value={form.data.wilaya_id}
                                        onValueChange={handleWilayaChange}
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
                                    <InputError
                                        message={form.errors.wilaya_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="commune_id">Commune</Label>
                                    <Select
                                        value={form.data.commune_id}
                                        onValueChange={(value) =>
                                            form.setData('commune_id', value)
                                        }
                                    >
                                        <SelectTrigger id="commune_id">
                                            <SelectValue placeholder="Select commune" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {filteredCommunes.map((c) => (
                                                <SelectItem
                                                    key={c.id}
                                                    value={String(c.id)}
                                                >
                                                    {c.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {form.data.delivery_type === 'desk' ? (
                                <div className="space-y-1.5">
                                    <Label htmlFor="desk_name">
                                        Stop Desk Location
                                    </Label>
                                    <Select
                                        value={form.data.desk_name}
                                        onValueChange={(value) =>
                                            form.setData('desk_name', value)
                                        }
                                    >
                                        <SelectTrigger id="desk_name">
                                            <SelectValue placeholder="Select stop desk" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {(selectedWilaya?.desks ?? []).map(
                                                (desk) => (
                                                    <SelectItem
                                                        key={desk}
                                                        value={desk}
                                                    >
                                                        {desk}
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <Label htmlFor="delivery_address">
                                        Delivery Address
                                    </Label>
                                    <Input
                                        id="delivery_address"
                                        value={form.data.delivery_address}
                                        onChange={(e) =>
                                            form.setData(
                                                'delivery_address',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Street, neighborhood..."
                                    />
                                </div>
                            )}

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
                                <div className="space-y-1.5">
                                    <Label htmlFor="notes">
                                        Notes (optional)
                                    </Label>
                                    <Input
                                        id="notes"
                                        value={form.data.notes}
                                        onChange={(e) =>
                                            form.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Call before delivery..."
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Live Order Verdict */}
                    <aside className="space-y-4 rounded border border-border bg-card p-5 lg:sticky lg:top-20 lg:col-span-5">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h2 className="text-sm font-semibold text-foreground">
                                Order Verdict
                            </h2>
                            <span className="text-[11px] text-muted-foreground">
                                Live COD summary
                            </span>
                        </div>

                        {/* Customer & Location Summary */}
                        <div className="space-y-1.5 rounded border border-border bg-secondary/30 p-3 text-xs">
                            <div className="font-medium text-foreground">
                                {form.data.customer_name || 'Customer name'}
                                {form.data.customer_phone && (
                                    <span
                                        dir="ltr"
                                        className="ms-2 font-normal text-muted-foreground"
                                    >
                                        {form.data.customer_phone}
                                    </span>
                                )}
                            </div>
                            <div className="text-muted-foreground">
                                {[selectedWilaya?.label, selectedCommune?.label]
                                    .filter(Boolean)
                                    .join(' · ') || 'No wilaya selected'}
                            </div>
                            <div className="text-muted-foreground">
                                {form.data.delivery_type === 'desk'
                                    ? `Stop Desk: ${form.data.desk_name || '—'}`
                                    : `Home: ${form.data.delivery_address || '—'}`}
                            </div>
                        </div>

                        {/* Itemized Products */}
                        <div className="space-y-2 text-xs">
                            <div className="font-medium text-muted-foreground">
                                Selected Products
                            </div>
                            {resolvedLines.length === 0 ? (
                                <div className="text-muted-foreground">
                                    No items selected.
                                </div>
                            ) : (
                                <div className="divide-y divide-border">
                                    {resolvedLines.map((line, i) => (
                                        <div
                                            key={`${i}-${line.product_variant_id}`}
                                            className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate font-medium text-foreground">
                                                    {line.variant?.label ??
                                                        'Select product'}
                                                </div>
                                                <div className="text-[11px] text-muted-foreground tabular-nums">
                                                    {line.quantity} ×{' '}
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            line.variant
                                                                ?.price_minor ??
                                                            0
                                                        }
                                                        currency={currencyCode}
                                                    />
                                                </div>
                                            </div>
                                            <div className="shrink-0 font-medium text-foreground">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        line.lineTotalMinor
                                                    }
                                                    currency={currencyCode}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Totals Breakdown */}
                        <div className="space-y-2 border-t border-border pt-3 text-xs">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>Products Subtotal</span>
                                <MoneyDisplay
                                    amountMinor={subtotalMinor}
                                    currency={currencyCode}
                                />
                            </div>
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>
                                    Delivery (
                                    {form.data.delivery_type === 'desk'
                                        ? 'Stop Desk'
                                        : 'Home'}
                                    )
                                </span>
                                <MoneyDisplay
                                    amountMinor={deliveryMinor}
                                    currency={currencyCode}
                                />
                            </div>
                            <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold text-foreground">
                                <span>Total COD</span>
                                <MoneyDisplay
                                    amountMinor={estimatedTotalMinor}
                                    currency={currencyCode}
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            size="lg"
                            disabled={
                                form.processing ||
                                variants.length === 0 ||
                                lines.length === 0
                            }
                        >
                            <CheckCircle2 className="me-1.5 size-4" />
                            {form.processing
                                ? 'Creating Order...'
                                : 'Create COD Order'}
                        </Button>
                    </aside>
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
