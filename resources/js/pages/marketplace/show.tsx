import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BadgeCheck,
    Banknote,
    BatteryCharging,
    Briefcase,
    CheckCircle2,
    Headphones,
    PhoneCall,
    ShieldCheck,
    ShoppingBag,
    Store,
    Truck,
    Wallet,
    Watch,
} from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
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
import { PublicLayout } from '@/layouts/public-layout';
import { show as directoryShow } from '@/routes/directory';
import { checkout, index, show as marketplaceShow } from '@/routes/marketplace';
import { home as storefrontHome } from '@/routes/storefront';

type SuggestionItem = {
    ulid: string;
    name: string;
    image_url: string | null;
    merchant_name: string;
    price_minor: number;
    currency_code: string;
    in_stock: boolean;
};

type MarketplaceShowProps = {
    product: {
        ulid: string;
        name: string;
        description: string | null;
        image_url: string | null;
        track_inventory: boolean;
        allow_overselling: boolean;
        merchant_name: string;
        merchant_business_slug: string | null;
        merchant_is_verified: boolean;
        merchant_store_subdomain: string | null;
        variants: Array<{
            id: number;
            name: string;
            sku: string | null;
            price_minor: number;
            currency_code: string;
            available_qty: number;
        }>;
    };
    suggestions: SuggestionItem[];
    wilayas: Array<{ id: number; label: string }>;
};

function ProductArtwork({
    name,
    large = false,
}: {
    name: string;
    large?: boolean;
}) {
    const key = name.toLowerCase();
    const cls = large ? 'size-20 text-primary/70' : 'size-10 text-primary/70';

    if (key.includes('watch')) {
        return <Watch className={cls} />;
    }
    if (
        key.includes('earbud') ||
        key.includes('headphone') ||
        key.includes('audio')
    ) {
        return <Headphones className={cls} />;
    }
    if (
        key.includes('powerbank') ||
        key.includes('charger') ||
        key.includes('battery')
    ) {
        return <BatteryCharging className={cls} />;
    }
    if (key.includes('wallet') || key.includes('card')) {
        return <Wallet className={cls} />;
    }
    if (
        key.includes('bag') ||
        key.includes('messenger') ||
        key.includes('backpack')
    ) {
        return <Briefcase className={cls} />;
    }

    return <ShoppingBag className={cls} />;
}

export default function MarketplaceShow({
    product,
    suggestions,
    wilayas,
}: MarketplaceShowProps) {
    const form = useForm({
        product_variant_id: product.variants[0]
            ? String(product.variants[0].id)
            : '',
        quantity: '1',
        customer_name: '',
        customer_phone: '',
        wilaya_id: wilayas[15]
            ? String(wilayas[15].id)
            : wilayas[0]
              ? String(wilayas[0].id)
              : '',
        delivery_address: '',
    });

    const selectedVariant =
        product.variants.find(
            (v) => String(v.id) === form.data.product_variant_id,
        ) ?? product.variants[0];
    const parsedQty = Number.parseInt(form.data.quantity || '1', 10);
    const qty = Number.isNaN(parsedQty)
        ? 1
        : Math.max(1, Math.min(50, parsedQty));
    const totalMinor = (selectedVariant?.price_minor ?? 0) * qty;
    const inStock =
        !product.track_inventory ||
        product.allow_overselling ||
        (selectedVariant?.available_qty ?? 0) > 0;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            product_variant_id: Number(data.product_variant_id),
            quantity: qty,
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            wilaya_id: Number(data.wilaya_id),
            delivery_address: data.delivery_address || null,
        }));
        form.post(checkout(product.ulid).url);
    };

    const handleGoBack = () => {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            router.visit(index().url);
        }
    };

    return (
        <PublicLayout>
            <Head title={`${product.name} — Souknet Marketplace`} />

            <div className="w-full space-y-10">
                {/* Breadcrumb */}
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
                    <span>{product.merchant_name}</span>
                    <span aria-hidden="true">/</span>
                    <span className="truncate font-medium text-foreground">
                        {product.name}
                    </span>
                </div>

                {/* Main Product Showcase + Sticky Checkout */}
                <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                    {/* Left Column: Visual + Details */}
                    <div className="space-y-6 lg:col-span-7">
                        <div className="grid gap-6 md:grid-cols-12">
                            {/* Product Media Box */}
                            <div className="md:col-span-6">
                                <div className="relative aspect-square w-full overflow-hidden rounded border border-border bg-secondary/60">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center">
                                            <ProductArtwork
                                                name={product.name}
                                                large
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Core Product Specs */}
                            <div className="flex flex-col justify-between space-y-4 md:col-span-6">
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <StatusBadge
                                            label={
                                                inStock
                                                    ? 'In Stock'
                                                    : 'Out of Stock'
                                            }
                                            tone={
                                                inStock ? 'success' : 'neutral'
                                            }
                                        />
                                        {product.track_inventory &&
                                            selectedVariant && (
                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                    {
                                                        selectedVariant.available_qty
                                                    }{' '}
                                                    units ready
                                                </span>
                                            )}
                                    </div>

                                    <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                                        {product.name}
                                    </h1>

                                    {selectedVariant && (
                                        <div className="text-2xl font-semibold text-primary tabular-nums">
                                            <MoneyDisplay
                                                amountMinor={
                                                    selectedVariant.price_minor
                                                }
                                                currency={
                                                    selectedVariant.currency_code
                                                }
                                            />
                                        </div>
                                    )}

                                    {selectedVariant?.sku && (
                                        <div className="text-xs text-muted-foreground">
                                            SKU:{' '}
                                            <span
                                                dir="ltr"
                                                className="font-mono text-foreground"
                                            >
                                                {selectedVariant.sku}
                                            </span>
                                        </div>
                                    )}

                                    {/* Variant Picker (when multiple variants exist) */}
                                    {product.variants.length > 1 && (
                                        <div className="space-y-2 pt-2">
                                            <div className="text-xs font-semibold text-foreground">
                                                Option
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                {product.variants.map((v) => {
                                                    const active =
                                                        String(v.id) ===
                                                        form.data
                                                            .product_variant_id;

                                                    return (
                                                        <button
                                                            key={v.id}
                                                            type="button"
                                                            onClick={() =>
                                                                form.setData(
                                                                    'product_variant_id',
                                                                    String(
                                                                        v.id,
                                                                    ),
                                                                )
                                                            }
                                                            className={`rounded-[3px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                                                                active
                                                                    ? 'border-primary bg-accent text-foreground'
                                                                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                                                            }`}
                                                        >
                                                            {v.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Seller Trust Card */}
                                <div className="rounded border border-border bg-secondary/35 p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <Store className="size-4 text-primary" />
                                            <span className="text-xs font-semibold text-foreground">
                                                {product.merchant_name}
                                            </span>
                                            {product.merchant_is_verified && (
                                                <BadgeCheck className="size-4 text-success" />
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-3 text-xs">
                                        {product.merchant_business_slug && (
                                            <Link
                                                href={
                                                    directoryShow(
                                                        product.merchant_business_slug,
                                                    ).url
                                                }
                                                className="font-medium text-primary hover:underline"
                                            >
                                                Business Profile
                                            </Link>
                                        )}
                                        {product.merchant_store_subdomain && (
                                            <Link
                                                href={
                                                    storefrontHome(
                                                        product.merchant_store_subdomain,
                                                    ).url
                                                }
                                                className="font-medium text-primary hover:underline"
                                            >
                                                Visit Merchant Store
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Product Description & COD Buyer Guarantees */}
                        <div className="space-y-4 rounded border border-border bg-card p-5">
                            <h2 className="text-sm font-semibold text-foreground">
                                Product Details
                            </h2>
                            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                                {product.description ||
                                    'Authentic merchant listing fulfilled directly through Souknet COD logistics.'}
                            </p>

                            <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                                <div className="flex items-start gap-2.5">
                                    <Banknote className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <div>
                                        <div className="text-xs font-medium text-foreground">
                                            Cash on Delivery
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                            Pay only when parcel arrives
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <PhoneCall className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <div>
                                        <div className="text-xs font-medium text-foreground">
                                            Order Confirmation
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                            Verified by phone before dispatch
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-2.5">
                                    <Truck className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <div>
                                        <div className="text-xs font-medium text-foreground">
                                            58-Wilaya Tracking
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                            Live tracking link after order
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Sticky Direct COD Checkout */}
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 rounded border border-border bg-card p-6 lg:sticky lg:top-20 lg:col-span-5"
                    >
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <div>
                                <h2 className="text-base font-semibold text-foreground">
                                    Direct Merchant COD Order
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    No card required — pay in DZD on delivery.
                                </p>
                            </div>
                            <ShieldCheck className="size-5 text-primary" />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="customer_name">Full Name</Label>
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
                                <Label htmlFor="customer_phone">Phone</Label>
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

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="wilaya_id">Wilaya</Label>
                                <Select
                                    value={form.data.wilaya_id}
                                    onValueChange={(v) =>
                                        form.setData('wilaya_id', v)
                                    }
                                >
                                    <SelectTrigger id="wilaya_id">
                                        <SelectValue />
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
                                <InputError message={form.errors.wilaya_id} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="quantity">Quantity</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    min="1"
                                    max="50"
                                    dir="ltr"
                                    value={form.data.quantity}
                                    onChange={(e) =>
                                        form.setData('quantity', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={form.errors.quantity} />
                            </div>
                        </div>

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
                                placeholder="Commune, street, or landmark"
                            />
                            <InputError
                                message={form.errors.delivery_address}
                            />
                        </div>

                        <InputError message={form.errors.product_variant_id} />

                        <div className="space-y-2 rounded border border-border bg-secondary/40 p-3.5 text-xs">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>
                                    {qty} × {product.name}
                                </span>
                                <MoneyDisplay
                                    amountMinor={totalMinor}
                                    currency={
                                        selectedVariant?.currency_code ?? 'DZD'
                                    }
                                />
                            </div>
                            <div className="flex items-center justify-between border-t border-border pt-2 text-sm font-semibold text-foreground">
                                <span>Total COD</span>
                                <MoneyDisplay
                                    amountMinor={totalMinor}
                                    currency={
                                        selectedVariant?.currency_code ?? 'DZD'
                                    }
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            size="lg"
                            disabled={
                                form.processing ||
                                !inStock ||
                                !form.data.product_variant_id ||
                                !form.data.wilaya_id
                            }
                        >
                            <CheckCircle2 className="me-1.5 size-4" />
                            {form.processing
                                ? 'Confirming Order...'
                                : inStock
                                  ? 'Confirm COD Order'
                                  : 'Currently Out of Stock'}
                        </Button>
                    </form>
                </div>

                {/* Product Suggestions */}
                {suggestions.length > 0 && (
                    <section className="space-y-4 border-t border-border pt-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    Suggested Marketplace Products
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    More items from {product.merchant_name} and
                                    verified Souknet sellers
                                </p>
                            </div>
                            <Link
                                href={index().url}
                                className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                            >
                                Browse all
                                <ArrowRight className="ms-1 size-3.5" />
                            </Link>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {suggestions.map((item) => (
                                <Link
                                    key={item.ulid}
                                    href={marketplaceShow(item.ulid).url}
                                    className="group flex flex-col justify-between overflow-hidden rounded border border-border bg-card transition-colors hover:border-primary/60"
                                >
                                    <div>
                                        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-secondary/60">
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center">
                                                    <ProductArtwork
                                                        name={item.name}
                                                    />
                                                </div>
                                            )}
                                            <span
                                                className={`absolute end-2 top-2 rounded-[3px] border border-border bg-background/95 px-2 py-0.5 text-[10px] font-semibold ${
                                                    item.in_stock
                                                        ? 'text-success'
                                                        : 'text-muted-foreground'
                                                }`}
                                            >
                                                {item.in_stock
                                                    ? 'In Stock'
                                                    : 'Out of Stock'}
                                            </span>
                                        </div>
                                        <div className="p-3.5">
                                            <div className="truncate text-[11px] text-muted-foreground">
                                                {item.merchant_name}
                                            </div>
                                            <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-foreground group-hover:text-primary">
                                                {item.name}
                                            </h3>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-border bg-secondary/25 px-3.5 py-2.5">
                                        <MoneyDisplay
                                            amountMinor={item.price_minor}
                                            currency={item.currency_code}
                                            className="text-sm font-semibold text-foreground"
                                        />
                                        <span className="text-xs font-medium text-primary">
                                            View →
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
