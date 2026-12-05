import { Head, Link } from '@inertiajs/react';
import { BadgeCheck, Globe, Mail, MapPin, Phone, Store } from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import {
    home as storefrontHome,
    product as storefrontProduct,
} from '@/routes/storefront';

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
        is_verified: boolean;
    };
    storefront: { name: string; subdomain: string } | null;
    catalog: Array<{
        slug: string;
        name: string;
        price_minor: number;
        currency_code: string;
    }>;
};

export default function BusinessDirectoryShow({
    business,
    storefront,
    catalog,
}: DirectoryShowProps) {
    return (
        <PublicLayout>
            <Head title={`${business.name} — Souknet Directory`} />
            <div className="space-y-8">
                <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                                {business.name}
                            </h1>
                            {business.is_verified && (
                                <StatusBadge label="Verified" tone="success" />
                            )}
                        </div>
                        {business.tagline && (
                            <p className="text-base text-muted-foreground">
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

                    {storefront && (
                        <Button asChild>
                            <Link
                                href={storefrontHome(storefront.subdomain).url}
                            >
                                <Store className="me-1.5 size-4" />
                                Visit Online Storefront
                            </Link>
                        </Button>
                    )}
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        {business.description && (
                            <section className="rounded border border-border bg-card p-6">
                                <h2 className="text-sm font-semibold text-foreground">
                                    About
                                </h2>
                                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                                    {business.description}
                                </p>
                            </section>
                        )}

                        {catalog.length > 0 && (
                            <section className="space-y-3">
                                <h2 className="text-base font-semibold text-foreground">
                                    Product Catalog
                                </h2>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {catalog.map((item) => (
                                        <div
                                            key={item.slug}
                                            className="flex items-center justify-between rounded border border-border bg-card p-4"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate font-medium text-foreground">
                                                    {item.name}
                                                </div>
                                                <div className="mt-0.5 text-sm font-semibold text-primary">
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
                                            {storefront && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <Link
                                                        href={
                                                            storefrontProduct({
                                                                subdomain:
                                                                    storefront.subdomain,
                                                                productSlug:
                                                                    item.slug,
                                                            }).url
                                                        }
                                                    >
                                                        Order
                                                    </Link>
                                                </Button>
                                            )}
                                        </div>
                                    ))}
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
            </div>
        </PublicLayout>
    );
}
