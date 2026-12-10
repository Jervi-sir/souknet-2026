import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Home,
    Minus,
    Package,
    Palette,
    Plus,
    ShieldCheck,
    ShoppingBag,
    Truck,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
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
import { PublicLayout } from '@/layouts/public-layout';
import { cn } from '@/lib/utils';
import { checkout, home } from '@/routes/storefront';

const PRODUCT_THEME_STYLES: Record<
    string,
    { label: string; wrapper: string; accentText: string; badge: string }
> = {
    editorial: {
        label: 'Editorial',
        wrapper: '',
        accentText: 'text-primary',
        badge: 'border-border bg-secondary text-foreground',
    },
    bold: {
        label: 'Bold Promo',
        wrapper:
            'rounded border border-orange-300/70 bg-orange-50/40 p-5 dark:border-orange-900/50 dark:bg-orange-950/20',
        accentText: 'text-orange-600 dark:text-orange-400',
        badge: 'border-orange-600 bg-orange-600 text-white',
    },
    warm: {
        label: 'Warm Artisan',
        wrapper:
            'rounded border border-amber-200/80 bg-amber-50/40 p-5 dark:border-amber-900/50 dark:bg-amber-950/20',
        accentText: 'text-amber-700 dark:text-amber-400',
        badge: 'border-amber-300 bg-amber-100 text-amber-900',
    },
    minimal: {
        label: 'Minimal Clean',
        wrapper: 'rounded border border-border bg-background p-5',
        accentText: 'text-foreground',
        badge: 'border-border bg-muted text-foreground',
    },
    luxury: {
        label: 'Luxury Showcase',
        wrapper:
            'rounded border border-amber-500/30 bg-zinc-950 p-5 text-zinc-100',
        accentText: 'text-amber-400',
        badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    },
    tech: {
        label: 'Tech Spec',
        wrapper:
            'rounded border border-blue-200/80 bg-blue-50/30 p-5 dark:border-blue-900/50 dark:bg-blue-950/20',
        accentText: 'text-blue-700 dark:text-blue-400',
        badge: 'border-blue-200 bg-blue-50 text-blue-700',
    },
};

type ProductVariantRow = {
    id: number;
    name: string;
    sku: string | null;
    price_minor: number;
    compare_at_price_minor?: number | null;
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

type StorefrontProductProps = {
    store: { name: string; subdomain: string };
    product: {
        slug: string;
        name: string;
        description: string | null;
        image_url: string | null;
        weight_grams?: number | null;
        themes?: string[];
        active_theme?: string;
        track_inventory: boolean;
        allow_overselling: boolean;
        variants: ProductVariantRow[];
    };
    wilayas: WilayaOption[];
    communes: CommuneOption[];
};

export default function StorefrontProduct({
    store,
    product,
    wilayas,
    communes,
}: StorefrontProductProps) {
    const supportedThemes =
        product.themes && product.themes.length > 0
            ? product.themes
            : ['editorial'];
    const [activeTheme, setActiveTheme] = useState(
        product.active_theme ?? supportedThemes[0],
    );
    const themeStyle =
        PRODUCT_THEME_STYLES[activeTheme] ?? PRODUCT_THEME_STYLES.editorial;

    // Cart quantities keyed by product_variant_id (default 1 on first variant for 1-step fast COD checkout)
    const [cartQuantities, setCartQuantities] = useState<
        Record<number, number>
    >(() => (product.variants[0] ? { [product.variants[0].id]: 1 } : {}));

    const defaultWilaya = wilayas[15] ?? wilayas[0];
    const defaultCommunesForWilaya = defaultWilaya
        ? communes.filter((c) => c.wilaya_id === defaultWilaya.id)
        : [];

    const form = useForm({
        first_name: '',
        last_name: '',
        customer_phone: '',
        secondary_phone: '',
        wilaya_id: defaultWilaya ? String(defaultWilaya.id) : '',
        commune_id: defaultCommunesForWilaya[0]
            ? String(defaultCommunesForWilaya[0].id)
            : '',
        delivery_type: 'home' as 'home' | 'desk',
        desk_name: defaultWilaya?.desks[0] ?? '',
        delivery_address: '',
    });

    const selectedWilaya = useMemo(
        () => wilayas.find((w) => String(w.id) === form.data.wilaya_id) ?? null,
        [wilayas, form.data.wilaya_id],
    );

    const filteredCommunes = useMemo(
        () =>
            communes.filter((c) => String(c.wilaya_id) === form.data.wilaya_id),
        [communes, form.data.wilaya_id],
    );

    const cartLines = useMemo(
        () =>
            product.variants
                .map((v) => ({
                    variant: v,
                    quantity: cartQuantities[v.id] ?? 0,
                }))
                .filter((line) => line.quantity > 0),
        [product.variants, cartQuantities],
    );

    const totalItemsCount = cartLines.reduce(
        (sum, line) => sum + line.quantity,
        0,
    );
    const subtotalMinor = cartLines.reduce(
        (sum, line) => sum + line.variant.price_minor * line.quantity,
        0,
    );
    const deliveryFeeMinor = selectedWilaya
        ? form.data.delivery_type === 'desk'
            ? selectedWilaya.desk_fee_minor
            : selectedWilaya.home_fee_minor
        : 0;
    const totalMinor = subtotalMinor + deliveryFeeMinor;
    const currencyCode = product.variants[0]?.currency_code ?? 'DZD';
    const primaryVariant = product.variants[0];

    const adjustVariantQty = (variantId: number, delta: number) => {
        setCartQuantities((prev) => {
            const current = prev[variantId] ?? 0;
            const next = Math.max(0, Math.min(50, current + delta));
            const updated = { ...prev, [variantId]: next };
            // Keep at least 1 item selected if only 1 variant exists
            if (product.variants.length === 1 && next === 0) {
                return { [variantId]: 1 };
            }
            return updated;
        });
    };

    const handleWilayaChange = (nextWilayaId: string) => {
        const nextWilaya = wilayas.find((w) => String(w.id) === nextWilayaId);
        const nextCommunes = communes.filter(
            (c) => String(c.wilaya_id) === nextWilayaId,
        );
        form.setData((data) => ({
            ...data,
            wilaya_id: nextWilayaId,
            commune_id: nextCommunes[0] ? String(nextCommunes[0].id) : '',
            desk_name: nextWilaya?.desks[0] ?? '',
        }));
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (cartLines.length === 0) {
            return;
        }

        form.transform((data) => ({
            first_name: data.first_name,
            last_name: data.last_name,
            customer_phone: data.customer_phone,
            secondary_phone: data.secondary_phone || null,
            wilaya_id: Number(data.wilaya_id),
            commune_id: data.commune_id ? Number(data.commune_id) : null,
            delivery_type: data.delivery_type,
            desk_name: data.delivery_type === 'desk' ? data.desk_name : null,
            delivery_address:
                data.delivery_type === 'home'
                    ? data.delivery_address || null
                    : null,
            items: cartLines.map((line) => ({
                product_variant_id: line.variant.id,
                quantity: line.quantity,
            })),
        }));

        form.post(checkout(store.subdomain).url);
    };

    const formErrors = form.errors as Record<string, string | undefined>;

    return (
        <PublicLayout
            brandTitle={store.name}
            brandHref={home(store.subdomain).url}
        >
            <Head title={`${product.name} — ${store.name}`} />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href={home(store.subdomain).url}
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to {store.name}
                    </Link>

                    {supportedThemes.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Palette className="size-3.5" />
                                Theme:
                            </span>
                            {supportedThemes.map((code) => {
                                const meta =
                                    PRODUCT_THEME_STYLES[code] ??
                                    PRODUCT_THEME_STYLES.editorial;
                                return (
                                    <button
                                        key={code}
                                        type="button"
                                        onClick={() => setActiveTheme(code)}
                                        className={cn(
                                            'rounded border px-2 py-0.5 text-xs font-medium transition-colors',
                                            activeTheme === code
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {meta.label}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div
                    className={cn(
                        'grid gap-8 lg:grid-cols-12',
                        themeStyle.wrapper,
                    )}
                >
                    {/* Left Column: Product Showcase & Cart Item Quantities */}
                    <div className="space-y-5 lg:col-span-6">
                        {product.image_url ? (
                            <div className="overflow-hidden rounded border border-border bg-secondary/30">
                                <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="aspect-[4/3] w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex aspect-[4/3] items-center justify-center rounded border border-border bg-secondary/30 text-muted-foreground">
                                <Package className="size-10 opacity-50" />
                            </div>
                        )}

                        <div className="space-y-3">
                            <span
                                className={cn(
                                    'inline-flex rounded border px-2.5 py-0.5 text-xs font-medium',
                                    themeStyle.badge,
                                )}
                            >
                                {themeStyle.label}
                            </span>

                            <h1 className="text-3xl font-semibold tracking-tight">
                                {product.name}
                            </h1>

                            {primaryVariant && (
                                <div className="flex flex-wrap items-baseline gap-3">
                                    <div
                                        className={cn(
                                            'text-2xl font-semibold',
                                            themeStyle.accentText,
                                        )}
                                    >
                                        <MoneyDisplay
                                            amountMinor={
                                                primaryVariant.price_minor
                                            }
                                            currency={
                                                primaryVariant.currency_code
                                            }
                                        />
                                    </div>
                                    {primaryVariant.compare_at_price_minor &&
                                        primaryVariant.compare_at_price_minor >
                                            primaryVariant.price_minor && (
                                            <span className="text-sm line-through opacity-60">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        primaryVariant.compare_at_price_minor
                                                    }
                                                    currency={
                                                        primaryVariant.currency_code
                                                    }
                                                />
                                            </span>
                                        )}
                                    {product.weight_grams && (
                                        <span
                                            dir="ltr"
                                            className="text-xs opacity-70"
                                        >
                                            · {product.weight_grams}g
                                        </span>
                                    )}
                                </div>
                            )}

                            {product.description && (
                                <p className="text-sm leading-relaxed whitespace-pre-line opacity-80">
                                    {product.description}
                                </p>
                            )}
                        </div>

                        {/* Fast Cart Variant Selector */}
                        <div className="space-y-2.5 rounded border border-border bg-card p-4 text-card-foreground">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
                                    Select Items ({totalItemsCount} selected)
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Pay Cash on Delivery
                                </span>
                            </div>

                            <div className="divide-y divide-border">
                                {product.variants.map((variant) => {
                                    const qty = cartQuantities[variant.id] ?? 0;

                                    return (
                                        <div
                                            key={variant.id}
                                            className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                                        >
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium text-foreground">
                                                    {variant.name}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            variant.price_minor
                                                        }
                                                        currency={
                                                            variant.currency_code
                                                        }
                                                        className="font-semibold text-primary"
                                                    />
                                                    {product.track_inventory &&
                                                        !product.allow_overselling && (
                                                            <span>
                                                                ·{' '}
                                                                {
                                                                    variant.available_qty
                                                                }{' '}
                                                                in stock
                                                            </span>
                                                        )}
                                                </div>
                                            </div>

                                            <div className="inline-flex items-center gap-1.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-8"
                                                    onClick={() =>
                                                        adjustVariantQty(
                                                            variant.id,
                                                            -1,
                                                        )
                                                    }
                                                    disabled={
                                                        qty === 0 ||
                                                        (product.variants
                                                            .length === 1 &&
                                                            qty <= 1)
                                                    }
                                                    aria-label={`Decrease ${variant.name} quantity`}
                                                >
                                                    <Minus className="size-3.5" />
                                                </Button>
                                                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                                                    {qty}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-8"
                                                    onClick={() =>
                                                        adjustVariantQty(
                                                            variant.id,
                                                            1,
                                                        )
                                                    }
                                                    aria-label={`Increase ${variant.name} quantity`}
                                                >
                                                    <Plus className="size-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs opacity-80">
                            <span className="inline-flex items-center gap-1.5">
                                <Truck className="size-4 text-primary" />
                                58 Wilayas Delivery
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="size-4 text-primary" />
                                Cash on Delivery
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="size-4 text-primary" />
                                Verified Merchant
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Fast COD Checkout Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 rounded border border-border bg-card p-6 text-card-foreground lg:col-span-6"
                    >
                        <div className="border-b border-border pb-3">
                            <h2 className="text-base font-semibold text-foreground">
                                Fast Cash on Delivery Checkout
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Fill in your contact and delivery details to
                                place your order immediately.
                            </p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="first_name">First Name</Label>
                                <Input
                                    id="first_name"
                                    value={form.data.first_name}
                                    onChange={(e) =>
                                        form.setData(
                                            'first_name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Amine"
                                    required
                                />
                                <InputError message={formErrors.first_name} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="last_name">Family Name</Label>
                                <Input
                                    id="last_name"
                                    value={form.data.last_name}
                                    onChange={(e) =>
                                        form.setData(
                                            'last_name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Benali"
                                    required
                                />
                                <InputError message={formErrors.last_name} />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="customer_phone">
                                    Phone Number 1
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
                                    message={formErrors.customer_phone}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="secondary_phone">
                                    Phone Number 2 (optional)
                                </Label>
                                <Input
                                    id="secondary_phone"
                                    dir="ltr"
                                    value={form.data.secondary_phone}
                                    onChange={(e) =>
                                        form.setData(
                                            'secondary_phone',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="0661 00 00 00"
                                />
                                <InputError
                                    message={formErrors.secondary_phone}
                                />
                            </div>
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
                                <InputError message={formErrors.wilaya_id} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="commune_id">Commune</Label>
                                <Select
                                    value={form.data.commune_id}
                                    onValueChange={(v) =>
                                        form.setData('commune_id', v)
                                    }
                                    disabled={filteredCommunes.length === 0}
                                >
                                    <SelectTrigger id="commune_id">
                                        <SelectValue
                                            placeholder={
                                                filteredCommunes.length === 0
                                                    ? 'Main center'
                                                    : 'Select commune'
                                            }
                                        />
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
                                <InputError message={formErrors.commune_id} />
                            </div>
                        </div>

                        {/* Delivery Type Selector: Home vs Stop-Desk */}
                        <div className="space-y-2">
                            <Label>Delivery Type</Label>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        form.setData('delivery_type', 'home')
                                    }
                                    className={cn(
                                        'flex items-center justify-between rounded border p-3 text-start transition-colors',
                                        form.data.delivery_type === 'home'
                                            ? 'border-primary bg-primary/5'
                                            : 'border-border bg-background hover:border-primary/40',
                                    )}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Home className="size-4 text-primary" />
                                        <div>
                                            <div className="text-xs font-semibold text-foreground">
                                                Home Delivery
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                Door-to-door courier
                                            </div>
                                        </div>
                                    </div>
                                    {selectedWilaya && (
                                        <MoneyDisplay
                                            amountMinor={
                                                selectedWilaya.home_fee_minor
                                            }
                                            currency={currencyCode}
                                            className="text-xs font-semibold text-foreground"
                                        />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        form.setData('delivery_type', 'desk')
                                    }
                                    className={cn(
                                        'flex items-center justify-between rounded border p-3 text-start transition-colors',
                                        form.data.delivery_type === 'desk'
                                            ? 'border-primary bg-primary/5'
                                            : 'border-border bg-background hover:border-primary/40',
                                    )}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Building2 className="size-4 text-primary" />
                                        <div>
                                            <div className="text-xs font-semibold text-foreground">
                                                Stop-Desk Pickup
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                Pick up at local desk
                                            </div>
                                        </div>
                                    </div>
                                    {selectedWilaya && (
                                        <MoneyDisplay
                                            amountMinor={
                                                selectedWilaya.desk_fee_minor
                                            }
                                            currency={currencyCode}
                                            className="text-xs font-semibold text-primary"
                                        />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Conditional Desk Selector or Home Address */}
                        {form.data.delivery_type === 'desk' ? (
                            <div className="space-y-1.5">
                                <Label htmlFor="desk_name">
                                    Select Stop-Desk Location
                                </Label>
                                <Select
                                    value={form.data.desk_name}
                                    onValueChange={(v) =>
                                        form.setData('desk_name', v)
                                    }
                                >
                                    <SelectTrigger id="desk_name">
                                        <SelectValue placeholder="Choose pickup desk" />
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
                                <InputError message={formErrors.desk_name} />
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label htmlFor="delivery_address">
                                    Street / Delivery Address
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
                                    placeholder="Cité 500 logements, Bâtiment B..."
                                />
                                <InputError
                                    message={formErrors.delivery_address}
                                />
                            </div>
                        )}

                        <InputError message={formErrors.quantity} />

                        {/* Totals Summary */}
                        <div className="space-y-2 rounded border border-border bg-secondary/40 p-4 text-sm">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    Items selected ({totalItemsCount}{' '}
                                    {totalItemsCount === 1 ? 'item' : 'items'})
                                </span>
                                <MoneyDisplay
                                    amountMinor={subtotalMinor}
                                    currency={currencyCode}
                                    className="font-medium text-foreground"
                                />
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    Delivery (
                                    {form.data.delivery_type === 'desk'
                                        ? 'Stop-Desk'
                                        : 'Home'}
                                    )
                                </span>
                                <MoneyDisplay
                                    amountMinor={deliveryFeeMinor}
                                    currency={currencyCode}
                                    className="font-medium text-foreground"
                                />
                            </div>
                            <div className="flex items-center justify-between border-t border-border pt-2">
                                <span className="font-semibold text-foreground">
                                    Total COD
                                </span>
                                <span className="text-lg font-bold text-primary">
                                    <MoneyDisplay
                                        amountMinor={totalMinor}
                                        currency={currencyCode}
                                    />
                                </span>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            disabled={form.processing || totalItemsCount === 0}
                        >
                            <ShoppingBag className="me-2 size-4" />
                            {form.processing
                                ? 'Placing COD Order...'
                                : `Confirm COD Order (${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'items'})`}
                        </Button>
                    </form>
                </div>
            </div>
        </PublicLayout>
    );
}
