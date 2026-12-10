import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BadgeCheck,
    Building2,
    Globe,
    Mail,
    MapPin,
    Phone,
    ShoppingBag,
    Store,
} from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import {
    index as directoryIndex,
    show as directoryShow,
} from '@/routes/directory';
import { show as marketplaceShow } from '@/routes/marketplace';
import {
    home as storefrontHome,
    product as storefrontProduct,
} from '@/routes/storefront';

type RelatedBusiness = {
    slug: string;
    name: string;
    tagline: string | null;
    category: string | null;
    wilaya: string | null;
    is_verified: boolean;
    logo_url: string | null;
    cover_url: string | null;
};

type DirectoryShowProps = {
    business: {
        slug: string;
        name: string;
        tagline: string | null;
        description: string | null;
        category: string | null;
        wilaya: string | null;
        address_line: string | null;
        phone: string | null;
        email: string | null;
        website_url: string | null;
        logo_url: string | null;
        cover_url: string | null;
        is_verified: boolean;
    };
    storefront: { name: string; subdomain: string } | null;
    catalog: Array<{
        ulid: string;
        slug: string;
        name: string;
        image_url: string | null;
        is_marketplace_published: boolean;
        price_minor: number;
        currency_code: string;
    }>;
    relatedBusinesses: RelatedBusiness[];
};

function getInitials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase() ?? '')
        .join('');
}

export default function BusinessDirectoryShow({
    business,
    storefront,
    catalog,
    relatedBusinesses,
}: DirectoryShowProps) {
    return (
        <PublicLayout>
            <Head title={`${business.name} — Souknet Directory`} />

            <div className="w-full space-y-8">
                {/* Breadcrumb */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Link
                        href={directoryIndex().url}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" />
                        Business Directory
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="truncate font-medium text-foreground">
                        {business.name}
                    </span>
                </div>

                {/* Supplier Header Card with Cover + Logo */}
                <div className="overflow-hidden rounded border border-border bg-card">
                    <div className="relative h-36 w-full border-b border-border bg-secondary/60 sm:h-44">
                        {business.cover_url ? (
                            <img
                                src={business.cover_url}
                                alt={business.name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center">
                                <Building2 className="size-12 text-primary/40" />
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
                        <div className="flex items-start gap-4">
                            {business.logo_url ? (
                                <img
                                    src={business.logo_url}
                                    alt={`${business.name} logo`}
                                    className="size-16 shrink-0 rounded border border-border bg-background object-cover sm:size-20"
                                />
                            ) : (
                                <div className="flex size-16 shrink-0 items-center justify-center rounded border border-border bg-secondary text-lg font-semibold text-foreground sm:size-20">
                                    {getInitials(business.name)}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                                        {business.name}
                                    </h1>
                                    {business.is_verified && (
                                        <StatusBadge
                                            label="Verified"
                                            tone="success"
                                        />
                                    )}
                                </div>
                                {business.tagline && (
                                    <p className="max-w-2xl text-sm text-muted-foreground">
                                        {business.tagline}
                                    </p>
                                )}
                                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                                    {business.category && (
                                        <span>{business.category}</span>
                                    )}
                                    {business.wilaya && (
                                        <span className="flex items-center gap-1">
                                            <MapPin className="size-3.5" />
                                            {business.wilaya}
                                        </span>
                                    )}
                                    {business.is_verified && (
                                        <span className="flex items-center gap-1 text-success">
                                            <BadgeCheck className="size-3.5" />
                                            Verified on Souknet
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {storefront && (
                            <Button asChild className="shrink-0">
                                <Link
                                    href={
                                        storefrontHome(storefront.subdomain).url
                                    }
                                >
                                    <Store className="me-1.5 size-4" />
                                    Visit Online Storefront
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* About + Catalog + Contact */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        {business.description && (
                            <section className="rounded border border-border bg-card p-6">
                                <h2 className="text-sm font-semibold text-foreground">
                                    About {business.name}
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                                    {business.description}
                                </p>
                            </section>
                        )}

                        {catalog.length > 0 && (
                            <section className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-foreground">
                                        Product Catalog ({catalog.length})
                                    </h2>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                                    {catalog.map((item) => {
                                        const orderHref = storefront
                                            ? storefrontProduct({
                                                  subdomain:
                                                      storefront.subdomain,
                                                  productSlug: item.slug,
                                              }).url
                                            : item.is_marketplace_published
                                              ? marketplaceShow(item.ulid).url
                                              : null;

                                        return (
                                            <div
                                                key={item.slug}
                                                className="flex flex-col justify-between overflow-hidden rounded border border-border bg-card"
                                            >
                                                <div>
                                                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-border bg-secondary/60">
                                                        {item.image_url ? (
                                                            <img
                                                                src={
                                                                    item.image_url
                                                                }
                                                                alt={item.name}
                                                                loading="lazy"
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center">
                                                                <ShoppingBag className="size-8 text-primary/60" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="p-3.5">
                                                        <div className="line-clamp-2 text-sm font-medium text-foreground">
                                                            {item.name}
                                                        </div>
                                                        <div className="mt-1.5 text-sm font-semibold text-primary tabular-nums">
                                                            <MoneyDisplay
                                                                amountMinor={
                                                                    item.price_minor
                                                                }
                                                                currency={
                                                                    item.currency_code
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {orderHref && (
                                                    <div className="border-t border-border bg-secondary/25 px-3.5 py-2">
                                                        <Link
                                                            href={orderHref}
                                                            className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                                                        >
                                                            Order COD
                                                            <ArrowRight className="ms-1 size-3.5" />
                                                        </Link>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </div>

                    <aside className="space-y-4">
                        <div className="rounded border border-border bg-card p-5 text-sm">
                            <h2 className="font-semibold text-foreground">
                                Contact Information
                            </h2>
                            <ul className="mt-3 space-y-2.5 text-muted-foreground">
                                {business.phone && (
                                    <li className="flex items-center gap-2">
                                        <Phone className="size-4 shrink-0" />
                                        <a
                                            href={`tel:${business.phone}`}
                                            dir="ltr"
                                            className="tabular-nums hover:text-foreground"
                                        >
                                            {business.phone}
                                        </a>
                                    </li>
                                )}
                                {business.email && (
                                    <li className="flex items-center gap-2">
                                        <Mail className="size-4 shrink-0" />
                                        <a
                                            href={`mailto:${business.email}`}
                                            dir="ltr"
                                            className="hover:text-foreground"
                                        >
                                            {business.email}
                                        </a>
                                    </li>
                                )}
                                {business.website_url && (
                                    <li className="flex items-center gap-2">
                                        <Globe className="size-4 shrink-0" />
                                        <a
                                            href={business.website_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            dir="ltr"
                                            className="truncate hover:text-foreground"
                                        >
                                            {business.website_url}
                                        </a>
                                    </li>
                                )}
                                {business.address_line && (
                                    <li className="flex items-start gap-2">
                                        <MapPin className="mt-0.5 size-4 shrink-0" />
                                        <span>{business.address_line}</span>
                                    </li>
                                )}
                            </ul>
                        </div>
                    </aside>
                </div>

                {/* Related / Suggested Businesses */}
                {relatedBusinesses.length > 0 && (
                    <section className="space-y-4 border-t border-border pt-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    Similar Algerian Businesses
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Other verified suppliers and brands on
                                    Souknet
                                </p>
                            </div>
                            <Link
                                href={directoryIndex().url}
                                className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                            >
                                All businesses
                                <ArrowRight className="ms-1 size-3.5" />
                            </Link>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {relatedBusinesses.map((rel) => (
                                <Link
                                    key={rel.slug}
                                    href={directoryShow(rel.slug).url}
                                    className="group overflow-hidden rounded border border-border bg-card transition-colors hover:border-primary/60"
                                >
                                    <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-border bg-secondary/60">
                                        {rel.cover_url ? (
                                            <img
                                                src={rel.cover_url}
                                                alt={rel.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <Building2 className="size-8 text-primary/60" />
                                            </div>
                                        )}
                                        {rel.is_verified && (
                                            <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-[3px] border border-border bg-background/95 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                                <BadgeCheck className="size-3 text-success" />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center gap-3">
                                            {rel.logo_url ? (
                                                <img
                                                    src={rel.logo_url}
                                                    alt={`${rel.name} logo`}
                                                    loading="lazy"
                                                    className="size-10 shrink-0 rounded border border-border object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border bg-secondary text-xs font-semibold text-foreground">
                                                    {getInitials(rel.name)}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                                                    {rel.name}
                                                </h3>
                                                {rel.category && (
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {rel.category}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        {rel.wilaya && (
                                            <div className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <MapPin className="size-3" />
                                                {rel.wilaya}
                                            </div>
                                        )}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* Related / Suggested Businesses */}
                {relatedBusinesses.length > 0 && (
                    <section className="space-y-4 border-t border-border pt-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    Similar Algerian Businesses
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Other verified suppliers and brands on
                                    Souknet
                                </p>
                            </div>
                            <Link
                                href={directoryIndex().url}
                                className="inline-flex items-center text-xs font-medium text-primary hover:underline"
                            >
                                All businesses
                                <ArrowRight className="ms-1 size-3.5" />
                            </Link>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {relatedBusinesses.map((rel) => (
                                <Link
                                    key={rel.slug}
                                    href={directoryShow(rel.slug).url}
                                    className="group overflow-hidden rounded border border-border bg-card transition-colors hover:border-primary/60"
                                >
                                    <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-border bg-secondary/60">
                                        {rel.cover_url ? (
                                            <img
                                                src={rel.cover_url}
                                                alt={rel.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <Building2 className="size-8 text-primary/60" />
                                            </div>
                                        )}
                                        {rel.is_verified && (
                                            <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-[3px] border border-border bg-background/95 px-2 py-0.5 text-[10px] font-semibold text-foreground">
                                                <BadgeCheck className="size-3 text-success" />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-4">
                                        <div className="flex items-center gap-3">
                                            {rel.logo_url ? (
                                                <img
                                                    src={rel.logo_url}
                                                    alt={`${rel.name} logo`}
                                                    loading="lazy"
                                                    className="size-10 shrink-0 rounded border border-border object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border bg-secondary text-xs font-semibold text-foreground">
                                                    {getInitials(rel.name)}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                                                    {rel.name}
                                                </h3>
                                                {rel.category && (
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {rel.category}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        {rel.wilaya && (
                                            <div className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <MapPin className="size-3" />
                                                {rel.wilaya}
                                            </div>
                                        )}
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
