import { Head, Link } from '@inertiajs/react';
import { Package } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { PublicLayout } from '@/layouts/public-layout';
import { home, product } from '@/routes/storefront';

type StorefrontHomeProps = {
    store: { name: string; subdomain: string };
    products: Array<{
        slug: string;
        name: string;
        description: string | null;
        price_minor: number;
        currency_code: string;
        in_stock: boolean;
    }>;
};

export default function StorefrontHome({
    store,
    products,
}: StorefrontHomeProps) {
    return (
        <PublicLayout
            brandTitle={store.name}
            brandHref={home(store.subdomain).url}
        >
            <Head title={`${store.name} — Online Storefront`} />
            <div className="space-y-8">
                <div className="space-y-2 border-b border-border pb-6">
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                        {store.name}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Cash on Delivery available across all 58 Algerian
                        wilayas.
                    </p>
                </div>

                {products.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No products available yet"
                        description="This storefront has not published any active products yet."
                    />
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((item) => (
                            <Link
                                key={item.slug}
                                href={
                                    product({
                                        subdomain: store.subdomain,
                                        productSlug: item.slug,
                                    }).url
                                }
                                className="group flex flex-col justify-between rounded border border-border bg-card p-5 transition-colors hover:border-primary/60"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="text-base font-semibold text-foreground group-hover:text-primary">
                                            {item.name}
                                        </h2>
                                        <StatusBadge
                                            label={
                                                item.in_stock
                                                    ? 'In Stock'
                                                    : 'Out of Stock'
                                            }
                                            tone={
                                                item.in_stock
                                                    ? 'success'
                                                    : 'neutral'
                                            }
                                        />
                                    </div>
                                    {item.description && (
                                        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                            {item.description}
                                        </p>
                                    )}
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                                    <span className="text-base font-semibold text-foreground">
                                        <MoneyDisplay
                                            amountMinor={item.price_minor}
                                            currency={item.currency_code}
                                        />
                                    </span>
                                    <span className="text-xs font-medium text-primary">
                                        Order COD →
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}
