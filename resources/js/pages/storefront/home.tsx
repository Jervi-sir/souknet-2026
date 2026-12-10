import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, Package, ShoppingBag } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { PublicLayout } from '@/layouts/public-layout';
import type { StorefrontSections } from '@/pages/dashboard/storefront-builder/edit';
import { home, product } from '@/routes/storefront';

type StorefrontHomeProps = {
    store: { name: string; subdomain: string };
    design?: {
        ulid: string;
        slug: string;
        theme_preset: string;
        primary_color: string;
        sections: StorefrontSections;
    } | null;
    products: Array<{
        slug: string;
        name: string;
        description: string | null;
        image_url?: string | null;
        price_minor: number;
        currency_code: string;
        in_stock: boolean;
    }>;
};

export default function StorefrontHome({
    store,
    design = null,
    products,
}: StorefrontHomeProps) {
    const sections = design?.sections ?? null;
    const accent = design?.primary_color ?? '#365C48';

    const gridCols =
        sections?.catalog.columns === 2
            ? 'sm:grid-cols-2'
            : sections?.catalog.columns === 4
              ? 'sm:grid-cols-2 lg:grid-cols-4'
              : 'sm:grid-cols-2 lg:grid-cols-3';

    return (
        <PublicLayout
            brandTitle={store.name}
            brandHref={home(store.subdomain).url}
        >
            <Head title={`${store.name} — Souknet Storefront`} />

            <div className="w-full space-y-8">
                {/* Optional Announcement Bar */}
                {sections?.announcement.enabled &&
                    sections.announcement.text && (
                        <div
                            className="rounded px-4 py-2.5 text-center text-xs font-medium text-white"
                            style={{ backgroundColor: accent }}
                        >
                            {sections.announcement.text}
                        </div>
                    )}

                {/* Hero Section */}
                {(!sections || sections.hero.enabled) && (
                    <div
                        className={`space-y-3 border-b border-border pb-8 ${
                            sections?.hero.alignment === 'center'
                                ? 'text-center'
                                : 'text-start'
                        }`}
                    >
                        {sections?.hero.eyebrow && (
                            <div
                                className="text-xs font-semibold uppercase"
                                style={{ color: accent }}
                            >
                                {sections.hero.eyebrow}
                            </div>
                        )}
                        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                            {sections?.hero.headline ?? store.name}
                        </h1>
                        <p
                            className={`max-w-2xl text-sm text-muted-foreground ${
                                sections?.hero.alignment === 'center'
                                    ? 'mx-auto'
                                    : ''
                            }`}
                        >
                            {sections?.hero.subheadline ??
                                'Cash on Delivery across all 58 Algerian wilayas.'}
                        </p>
                        {sections?.hero.cta_label && (
                            <div className="pt-2">
                                <a
                                    href="#catalog"
                                    className="inline-flex items-center rounded px-5 py-2.5 text-sm font-medium text-white"
                                    style={{ backgroundColor: accent }}
                                >
                                    {sections.hero.cta_label}
                                </a>
                            </div>
                        )}
                    </div>
                )}

                {/* Optional Trust Bar */}
                {sections?.trust_bar.enabled &&
                    sections.trust_bar.items.length > 0 && (
                        <div className="grid gap-3 rounded border border-border bg-card p-4 sm:grid-cols-3">
                            {sections.trust_bar.items.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center justify-center gap-2 text-xs font-medium text-foreground"
                                >
                                    <CheckCircle2
                                        className="size-4 shrink-0"
                                        style={{ color: accent }}
                                    />
                                    <span>{item}</span>
                                </div>
                            ))}
                        </div>
                    )}

                {/* Catalog Grid */}
                {(!sections || sections.catalog.enabled) && (
                    <section id="catalog" className="space-y-4">
                        {sections?.catalog.title && (
                            <h2 className="text-xl font-semibold text-foreground">
                                {sections.catalog.title}
                            </h2>
                        )}

                        {products.length === 0 ? (
                            <EmptyState
                                icon={Package}
                                title="No products available yet"
                                description="This merchant has not published any active products yet."
                            />
                        ) : (
                            <div className={`grid gap-5 ${gridCols}`}>
                                {products.map((item) => (
                                    <Link
                                        key={item.slug}
                                        href={
                                            product({
                                                subdomain: store.subdomain,
                                                productSlug: item.slug,
                                            }).url
                                        }
                                        className="group flex flex-col justify-between overflow-hidden rounded border border-border bg-card transition-colors hover:border-primary/60"
                                    >
                                        <div>
                                            <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden border-b border-border bg-secondary/60">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.name}
                                                        loading="lazy"
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                                    />
                                                ) : (
                                                    <ShoppingBag className="size-8 text-muted-foreground" />
                                                )}
                                            </div>
                                            <div className="p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="text-base font-semibold text-foreground group-hover:text-primary">
                                                        {item.name}
                                                    </h3>
                                                    <StatusBadge
                                                        label={
                                                            item.in_stock
                                                                ? 'In Stock'
                                                                : 'Out'
                                                        }
                                                        tone={
                                                            item.in_stock
                                                                ? 'success'
                                                                : 'neutral'
                                                        }
                                                    />
                                                </div>
                                                {(sections?.catalog
                                                    .show_description ??
                                                    true) &&
                                                    item.description && (
                                                        <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                                                            {item.description}
                                                        </p>
                                                    )}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-border bg-secondary/25 px-4 py-3">
                                            <span
                                                className="text-base font-semibold tabular-nums"
                                                style={{ color: accent }}
                                            >
                                                <MoneyDisplay
                                                    amountMinor={
                                                        item.price_minor
                                                    }
                                                    currency={
                                                        item.currency_code
                                                    }
                                                />
                                            </span>
                                            <span className="text-xs font-medium text-foreground">
                                                Order COD →
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* Optional About / Brand Story Banner */}
                {sections?.about.enabled && sections.about.title && (
                    <section className="rounded border border-border bg-secondary/40 p-6">
                        <h2 className="text-lg font-semibold text-foreground">
                            {sections.about.title}
                        </h2>
                        {sections.about.body && (
                            <p className="mt-2 max-w-3xl text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                                {sections.about.body}
                            </p>
                        )}
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
