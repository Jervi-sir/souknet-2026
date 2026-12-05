import { Head, Link, router } from '@inertiajs/react';
import { Package, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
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

type MarketplaceIndexProps = {
    products: Array<{
        ulid: string;
        name: string;
        description: string | null;
        merchant_name: string;
        price_minor: number;
        currency_code: string;
        in_stock: boolean;
    }>;
    filters: { q: string; sort: string };
};

export default function MarketplaceIndex({
    products,
    filters,
}: MarketplaceIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [sort, setSort] = useState(filters.sort);

    const handleFilter = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(
            index().url,
            { ...(q ? { q } : {}), sort },
            { preserveState: true, replace: true },
        );
    };

    return (
        <PublicLayout>
            <Head title="Souknet Marketplace" />
            <div className="space-y-8">
                <div className="space-y-2 border-b border-border pb-6">
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                        Souknet Marketplace
                    </h1>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                        Discover products directly from verified Algerian
                        merchants with Cash on Delivery.
                    </p>
                </div>

                <form
                    onSubmit={handleFilter}
                    className="grid gap-3 rounded border border-border bg-card p-4 sm:grid-cols-4"
                >
                    <Input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search products..."
                        className="sm:col-span-2"
                    />
                    <Select value={sort} onValueChange={setSort}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="newest">Newest</SelectItem>
                            <SelectItem value="price_asc">
                                Price: Low to High
                            </SelectItem>
                            <SelectItem value="price_desc">
                                Price: High to Low
                            </SelectItem>
                        </SelectContent>
                    </Select>
                    <Button type="submit">
                        <Search className="me-1.5 size-4" />
                        Search
                    </Button>
                </form>

                {products.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No marketplace products yet"
                        description="Merchants can publish products to the Souknet Marketplace directly from their Products dashboard."
                    />
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((item) => (
                            <Link
                                key={item.ulid}
                                href={show(item.ulid).url}
                                className="group flex flex-col justify-between rounded border border-border bg-card p-5 transition-colors hover:border-primary/60"
                            >
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        {item.merchant_name}
                                    </div>
                                    <div className="mt-1 flex items-start justify-between gap-2">
                                        <h2 className="text-base font-semibold text-foreground group-hover:text-primary">
                                            {item.name}
                                        </h2>
                                        <StatusBadge
                                            label={
                                                item.in_stock
                                                    ? 'Available'
                                                    : 'Out of Stock'
                                            }
                                            tone={
                                                item.in_stock
                                                    ? 'success'
                                                    : 'neutral'
                                            }
                                        />
                                    </div>
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                                    <span className="text-base font-semibold text-foreground">
                                        <MoneyDisplay
                                            amountMinor={item.price_minor}
                                            currency={item.currency_code}
                                        />
                                    </span>
                                    <span className="text-xs font-medium text-primary">
                                        View & Order →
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
