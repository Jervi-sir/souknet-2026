import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    CheckCircle2,
    Search,
    SlidersHorizontal,
    Store,
    X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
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
import { index, show } from '@/routes/directory';
import { home as storefrontHome } from '@/routes/storefront';

type DirectoryBusiness = {
    slug: string;
    name: string;
    tagline: string | null;
    category: string | null;
    wilaya: string | null;
    is_verified: boolean;
    logo_url: string | null;
    cover_url: string | null;
    product_count: number;
    store_subdomain: string | null;
};

type DirectoryIndexProps = {
    businesses: DirectoryBusiness[];
    categories: Array<{ id: number; label: string }>;
    wilayas: Array<{ id: number; label: string }>;
    filters: {
        q: string;
        category: string;
        wilaya: string;
        verified: boolean;
    };
};

function getInitials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? '')
        .join('');
}

export default function BusinessDirectoryIndex({
    businesses,
    categories,
    wilayas,
    filters,
}: DirectoryIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [category, setCategory] = useState(filters.category || 'all');
    const [wilaya, setWilaya] = useState(filters.wilaya || 'all');
    const [verified, setVerified] = useState(filters.verified);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const navigateWithFilters = (overrides?: {
        q?: string;
        category?: string;
        wilaya?: string;
        verified?: boolean;
    }) => {
        const nextQ = overrides?.q ?? q;
        const nextCategory = overrides?.category ?? category;
        const nextWilaya = overrides?.wilaya ?? wilaya;
        const nextVerified = overrides?.verified ?? verified;

        router.get(
            index().url,
            {
                ...(nextQ ? { q: nextQ } : {}),
                ...(nextCategory && nextCategory !== 'all'
                    ? { category: nextCategory }
                    : {}),
                ...(nextWilaya && nextWilaya !== 'all'
                    ? { wilaya: nextWilaya }
                    : {}),
                ...(nextVerified ? { verified: 1 } : {}),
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
        setCategory('all');
        setWilaya('all');
        setVerified(false);
        router.get(index().url, {}, { preserveState: true, replace: true });
    };

    const hasActiveFilters =
        Boolean(filters.q) ||
        Boolean(filters.category) ||
        Boolean(filters.wilaya) ||
        filters.verified;

    const activeCategoryLabel = categories.find(
        (c) => String(c.id) === filters.category,
    )?.label;
    const { auth } = usePage().props;
    const isInCustomerDashboard = Boolean(auth?.isCustomerOnly);

    const activeWilayaLabel = wilayas.find(
        (w) => String(w.id) === filters.wilaya,
    )?.label;

    return (
        <PublicLayout>
            <Head title="Algerian Business Directory — Souknet" />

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
                                <span>Algerian Business Directory</span>
                                <span aria-hidden="true">·</span>
                                <span>58 Wilayas</span>
                            </div>

                            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
                                Discover verified Algerian brands and suppliers.
                            </h1>

                            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                Explore local manufacturers, wholesalers, and
                                merchants across all 58 wilayas—each with a
                                public profile and optional COD storefront.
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
                                placeholder="Search Algerian suppliers, brands, or services..."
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
                                value={wilaya}
                                onValueChange={(value) => {
                                    setWilaya(value);
                                    navigateWithFilters({ wilaya: value });
                                }}
                            >
                                <SelectTrigger className="h-10">
                                    <SelectValue placeholder="All 58 wilayas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All 58 wilayas
                                    </SelectItem>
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

                        <Button type="submit" className="h-10 px-5">
                            Search
                        </Button>
                    </form>

                    {/* Quick Category Pills */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setCategory('all');
                                navigateWithFilters({ category: 'all' });
                            }}
                            className={`rounded-[3px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                                category === 'all'
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border bg-secondary text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            All Suppliers
                        </button>
                        {categories.slice(0, 8).map((c) => {
                            const selected = category === String(c.id);

                            return (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => {
                                        const next = String(c.id);
                                        setCategory(next);
                                        navigateWithFilters({ category: next });
                                    }}
                                    className={`rounded-[3px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                                        selected
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-secondary text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {c.label}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Mobile Filter Toggle */}
                <div className="flex items-center justify-between lg:hidden">
                    <span className="text-sm text-muted-foreground tabular-nums">
                        {businesses.length} business
                        {businesses.length === 1 ? '' : 'es'}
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

                {/* Editorial 2-Column Sidebar + Directory Grid */}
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
                                Verification
                            </div>
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground">
                                <Checkbox
                                    checked={verified}
                                    onCheckedChange={(checked) => {
                                        const next = Boolean(checked);
                                        setVerified(next);
                                        navigateWithFilters({
                                            verified: next,
                                        });
                                    }}
                                />
                                <span>Verified Businesses Only</span>
                            </label>
                        </div>

                        <div className="space-y-1">
                            <div className="mb-2 text-xs font-semibold text-foreground">
                                Categories
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setCategory('all');
                                    navigateWithFilters({ category: 'all' });
                                }}
                                className={`block w-full rounded px-2.5 py-1.5 text-start text-xs transition-colors ${
                                    category === 'all'
                                        ? 'bg-secondary font-medium text-foreground'
                                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                }`}
                            >
                                All Categories
                            </button>
                            {categories.map((c) => {
                                const selected = category === String(c.id);

                                return (
                                    <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => {
                                            const next = String(c.id);
                                            setCategory(next);
                                            navigateWithFilters({
                                                category: next,
                                            });
                                        }}
                                        className={`block w-full rounded px-2.5 py-1.5 text-start text-xs transition-colors ${
                                            selected
                                                ? 'bg-secondary font-medium text-foreground'
                                                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                        }`}
                                    >
                                        {c.label}
                                    </button>
                                );
                            })}
                        </div>
                    </aside>

                    {/* Right Discovery Grid */}
                    <div className="min-w-0 flex-1 space-y-5">
                        <div className="hidden items-center justify-between border-b border-border pb-3 lg:flex">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground tabular-nums">
                                    {businesses.length} business
                                    {businesses.length === 1 ? '' : 'es'}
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
                                {activeCategoryLabel && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        {activeCategoryLabel}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCategory('all');
                                                navigateWithFilters({
                                                    category: 'all',
                                                });
                                            }}
                                            aria-label="Remove category filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                                {activeWilayaLabel && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        {activeWilayaLabel}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setWilaya('all');
                                                navigateWithFilters({
                                                    wilaya: 'all',
                                                });
                                            }}
                                            aria-label="Remove wilaya filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                                {filters.verified && (
                                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-border bg-secondary px-2 py-0.5 text-foreground">
                                        Verified Only
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setVerified(false);
                                                navigateWithFilters({
                                                    verified: false,
                                                });
                                            }}
                                            aria-label="Remove verified filter"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                )}
                            </div>
                        </div>

                        {businesses.length === 0 ? (
                            <EmptyState
                                icon={Building2}
                                title="No matching businesses found"
                                description="Try clearing some filters or searching with broader keywords."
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
                                {businesses.map((biz) => (
                                    <div
                                        key={biz.slug}
                                        className="group flex flex-col justify-between rounded border border-border bg-card p-5 transition-colors hover:border-primary/50"
                                    >
                                        <Link
                                            href={show(biz.slug).url}
                                            className="block"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    {biz.logo_url ? (
                                                        <img
                                                            src={biz.logo_url}
                                                            alt={`${biz.name} logo`}
                                                            loading="lazy"
                                                            className="size-10 shrink-0 rounded border border-border object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border bg-secondary text-xs font-semibold text-foreground">
                                                            {getInitials(
                                                                biz.name,
                                                            )}
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <h2 className="truncate font-semibold text-foreground group-hover:text-primary">
                                                            {biz.name}
                                                        </h2>
                                                        {biz.category && (
                                                            <div className="truncate text-xs text-muted-foreground">
                                                                {biz.category}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                {biz.is_verified && (
                                                    <CheckCircle2
                                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                                        aria-label="Verified"
                                                    />
                                                )}
                                            </div>

                                            {biz.tagline && (
                                                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                                                    {biz.tagline}
                                                </p>
                                            )}

                                            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                {biz.wilaya && (
                                                    <span>{biz.wilaya}</span>
                                                )}
                                                {biz.wilaya && (
                                                    <span aria-hidden="true">
                                                        ·
                                                    </span>
                                                )}
                                                <span className="tabular-nums">
                                                    {biz.product_count} product
                                                    {biz.product_count === 1
                                                        ? ''
                                                        : 's'}
                                                </span>
                                            </div>
                                        </Link>

                                        <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                                            <Link
                                                href={show(biz.slug).url}
                                                className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                                            >
                                                View profile
                                                <ArrowRight className="ms-1 size-3.5" />
                                            </Link>

                                            {biz.store_subdomain && (
                                                <Link
                                                    href={
                                                        storefrontHome(
                                                            biz.store_subdomain,
                                                        ).url
                                                    }
                                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                                                >
                                                    <Store className="size-3.5 text-primary" />
                                                    Visit Store
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
