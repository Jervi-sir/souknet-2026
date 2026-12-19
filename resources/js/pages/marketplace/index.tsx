import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BatteryCharging,
    Briefcase,
    Headphones,
    Package,
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Wallet,
    Watch,
    X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { PublicLayout } from '@/layouts/public-layout';
import { index, show } from '@/routes/marketplace';

type MarketplaceProduct = {
    ulid: string;
    name: string;
    description: string | null;
    image_url: string | null;
    merchant_name: string;
    merchant_slug: string;
    price_minor: number;
    currency_code: string;
    in_stock: boolean;
};

type MarketplaceIndexProps = {
    products: MarketplaceProduct[];
    merchants: Array<{ slug: string; name: string }>;
    filters: {
        q: string;
        sort: string;
        in_stock: boolean;
        merchant: string;
    };
};

function ProductArtwork({ name }: { name: string }) {
    const key = name.toLowerCase();

    if (key.includes('watch')) {
        return <Watch className="size-9 text-primary/60" />;
    }
    if (
        key.includes('earbud') ||
        key.includes('headphone') ||
        key.includes('audio')
    ) {
        return <Headphones className="size-9 text-primary/60" />;
    }
    if (
        key.includes('powerbank') ||
        key.includes('charger') ||
        key.includes('battery')
    ) {
        return <BatteryCharging className="size-9 text-primary/60" />;
    }
    if (key.includes('wallet') || key.includes('card')) {
        return <Wallet className="size-9 text-primary/60" />;
    }
    if (
        key.includes('bag') ||
        key.includes('messenger') ||
        key.includes('backpack')
    ) {
        return <Briefcase className="size-9 text-primary/60" />;
    }

    return <ShoppingBag className="size-9 text-primary/60" />;
}

export default function MarketplaceIndex({
    products,
    merchants,
    filters,
}: MarketplaceIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [sort, setSort] = useState(filters.sort || 'newest');
    const [inStock, setInStock] = useState(filters.in_stock);
    const [merchant, setMerchant] = useState(filters.merchant || 'all');
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const navigateWithFilters = (overrides?: {
        q?: string;
        sort?: string;
        in_stock?: boolean;
        merchant?: string;
    }) => {
        const nextQ = overrides?.q ?? q;
        const nextSort = overrides?.sort ?? sort;
        const nextInStock = overrides?.in_stock ?? inStock;
        const nextMerchant = overrides?.merchant ?? merchant;

        router.get(
            index().url,
            {
                ...(nextQ ? { q: nextQ } : {}),
                ...(nextSort && nextSort !== 'newest'
                    ? { sort: nextSort }
                    : {}),
                ...(nextInStock ? { in_stock: 1 } : {}),
                ...(nextMerchant && nextMerchant !== 'all'
                    ? { merchant: nextMerchant }
                    : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        navigateWithFilters();
    };

    const clearAllFilters = () => {
        setQ('');
        setSort('newest');
        setInStock(false);
        setMerchant('all');
        router.get(index().url, {}, { preserveState: true, replace: true });
    };

    const hasActiveFilters =
        Boolean(filters.q) ||
        filters.sort !== 'newest' ||
        filters.in_stock ||
        Boolean(filters.merchant);

    const { auth } = usePage().props;
    const isInCustomerDashboard = Boolean(auth?.isCustomerOnly);

    const activeMerchantName = merchants.find(
        (m) => m.slug === filters.merchant,
    )?.name;

    return (
        <PublicLayout>
            <Head title="Souknet Marketplace" />

            <div
                className={
                    isInCustomerDashboard
                        ? 'w-full space-y-5'
                        : 'w-full space-y-10'
                }
            >
                {/* Editorial Header + Search */}
                <section
                    className={
                        isInCustomerDashboard
                            ? 'space-y-4 border-b border-border pb-5'
                            : 'space-y-6 border-b border-border pt-2 pb-8'
                    }
                >
                    {!isInCustomerDashboard && (
                        <div className="max-w-2xl space-y-3">
                            <div className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                <span>Souknet Marketplace</span>
                                <span aria-hidden="true">·</span>
                                <span>Cash on Delivery</span>
                            </div>

                            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                                Shop directly from verified Algerian merchants.
                            </h1>

                            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                Browse opted-in catalog products with
                                transparent DZD pricing and independent
                                per-merchant COD checkout.
                            </p>
                        </div>
                    )}

                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Search products across Algerian merchants..."
                                className="h-10 ps-9 pe-9"
                            />
                            {q && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQ('');
                                        navigateWithFilters({ q: '' });
                                    }}
                                    aria-label="Clear search"
                                    className="absolute inset-y-0 end-2.5 flex items-center text-muted-foreground hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>

                        <div className="sm:w-52">
                            <Select
                                value={merchant}
                                onValueChange={(value) => {
                                    setMerchant(value);
                                    navigateWithFilters({ merchant: value });
                                }}
                            >
                                <SelectTrigger className="h-10">
                                    <SelectValue placeholder="All Merchants" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Merchants
                                    </SelectItem>
                                    {merchants.map((m) => (
                                        <SelectItem key={m.slug} value={m.slug}>
                                            {m.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <Button type="submit" className="h-10 px-5">
                            Search
                        </Button>
                    </form>
                </section>

                {/* Mobile Filter Toggle */}
                <div className="flex items-center justify-between lg:hidden">
                    <span className="text-sm text-muted-foreground tabular-nums">
                        {products.length} product
                        {products.length === 1 ? '' : 's'}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    >
                        <SlidersHorizontal className="me-1.5 size-3.5" />
                        Filters
                    </Button>
                </div>

                {/* Editorial 2-Column Sidebar + Product Grid */}
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                    <aside
                        className={`w-full shrink-0 space-y-6 lg:block lg:w-60 ${
                            mobileFiltersOpen ? 'block' : 'hidden'
                        }`}
                    >
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
                                Refine
                            </span>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    className="text-xs font-medium text-primary hover:underline"
                                >
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="space-y-2.5 border-b border-border pb-5">
                            <div className="text-xs font-semibold text-foreground">
                                Availability
                            </div>
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground">
                                <Checkbox
                                    checked={inStock}
                                    onCheckedChange={(checked) => {
                                        const next = Boolean(checked);
                                        setInStock(next);
                                        navigateWithFilters({
                                            in_stock: next,
                                        });
                                    }}
                                />
                                <span>In Stock Only</span>
                            </label>
                        </div>

                        <div className="space-y-2.5 border-b border-border pb-5">
                            <div className="text-xs font-semibold text-foreground">
                                Sort By
                            </div>
                            <Select
                                value={sort}
                                onValueChange={(value) => {
                                    setSort(value);
                                    navigateWithFilters({ sort: value });
                                }}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="newest">
                                        Newest Arrivals
                                    </SelectItem>
                                    <SelectItem value="price_asc">
                                        Price: Low to High
                                    </SelectItem>
                                    <SelectItem value="price_desc">
                                        Price: High to Low
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <div className="mb-2 text-xs font-semibold text-foreground">
                                Merchants
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setMerchant('all');
                                    navigateWithFilters({ merchant: 'all' });
                                }}
                                className={`block w-full rounded px-2.5 py-1.5 text-start text-xs transition-colors ${
                                    merchant === 'all'
                                        ? 'bg-secondary font-medium text-foreground'
                                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                }`}
                            >
                                All Merchants
                            </button>
                            {merchants.map((m) => {
                                const selected = merchant === m.slug;

                                return (
                                    <button
                                        key={m.slug}
                                        type="button"
                                        onClick={() => {
                                            setMerchant(m.slug);
                                            navigateWithFilters({
                                                merchant: m.slug,
                                            });
                                        }}
                                        className={`block w-full rounded px-2.5 py-1.5 text-start text-xs transition-colors ${
                                            selected
                                                ? 'bg-secondary font-medium text-foreground'
                                                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                        }`}
                                    >
                                        {m.name}
                                    </button>
                                );
                            })}
                        </div>
                    </aside>

                    {/* Right Product Grid */}
                    <div className="min-w-0 flex-1 space-y-5">
                        <div className="hidden items-center justify-between border-b border-border pb-3 lg:flex">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground tabular-nums">
                                    {products.length} product
                                    {products.length === 1 ? '' : 's'}
                                </span>
                                {filters.q && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        “{filters.q}”
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setQ('');
                                                navigateWithFilters({ q: '' });
                                            }}
                                            aria-label="Remove keyword filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                                {activeMerchantName && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        {activeMerchantName}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMerchant('all');
                                                navigateWithFilters({
                                                    merchant: 'all',
                                                });
                                            }}
                                            aria-label="Remove seller filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                                {filters.in_stock && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        In Stock Only
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setInStock(false);
                                                navigateWithFilters({
                                                    in_stock: false,
                                                });
                                            }}
                                            aria-label="Remove stock filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                            </div>
                        </div>

                        {products.length === 0 ? (
                            <EmptyState
                                icon={Package}
                                title="No matching marketplace products"
                                description="Try clearing filters or searching for another item."
                                action={
                                    hasActiveFilters ? (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={clearAllFilters}
                                        >
                                            Reset Filters
                                        </Button>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                {products.map((item) => (
                                    <Link
                                        key={item.ulid}
                                        href={show(item.ulid).url}
                                        className="group flex flex-col justify-between overflow-hidden rounded border border-border bg-card transition-colors hover:border-primary/50"
                                    >
                                        <div>
                                            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-secondary/40">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center">
                                                        <ProductArtwork
                                                            name={item.name}
                                                        />
                                                    </div>
                                                )}

                                                {!item.in_stock && (
                                                    <span className="absolute end-2.5 top-2.5 rounded-[3px] border border-border bg-background/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                                        Out of Stock
                                                    </span>
                                                )}
                                            </div>

                                            <div className="p-5 pb-4">
                                                <div className="text-xs text-muted-foreground">
                                                    {item.merchant_name}
                                                </div>

                                                <h2 className="mt-1.5 line-clamp-2 font-medium text-foreground group-hover:text-primary">
                                                    {item.name}
                                                </h2>

                                                {item.description && (
                                                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                                                        {item.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mx-5 flex items-center justify-between border-t border-border py-3.5">
                                            <MoneyDisplay
                                                amountMinor={item.price_minor}
                                                currency={item.currency_code}
                                                className="text-sm font-semibold text-foreground"
                                            />
                                            <span className="inline-flex items-center text-xs font-medium text-primary">
                                                Order COD
                                                <ArrowRight className="ms-1 size-3.5" />
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
