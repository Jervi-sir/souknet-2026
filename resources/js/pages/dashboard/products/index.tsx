import { Head, router, useForm } from '@inertiajs/react';
import { Package, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';
import { index, store, toggleMarketplace } from '@/routes/dashboard/products';

type ProductRow = {
    ulid: string;
    name: string;
    slug: string;
    status: string;
    is_marketplace_published: boolean;
    sku: string | null;
    price_minor: number;
    currency_code: string;
    physical_qty: number;
    reserved_qty: number;
    available_qty: number;
};

type ProductsIndexProps = {
    products: ProductRow[];
    canCreate: boolean;
};

export default function ProductsIndex({
    products,
    canCreate,
}: ProductsIndexProps) {
    const form = useForm({
        name: '',
        sku: '',
        price_dzd: '',
        initial_stock: '10',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const priceDzd = Number.parseFloat(form.data.price_dzd || '0');
        const priceMinor = Math.max(0, Math.round(priceDzd * 100));
        const initialStock = Math.max(
            0,
            Number.parseInt(form.data.initial_stock || '0', 10),
        );

        form.transform(() => ({
            name: form.data.name,
            sku: form.data.sku || null,
            price_minor: priceMinor,
            initial_stock: initialStock,
        }));

        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <>
            <Head title="Products" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Products"
                    description="Organization-owned catalog shared across your stores and order channels."
                />

                {canCreate && (
                    <form
                        onSubmit={handleSubmit}
                        className="rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Add Product
                        </h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div className="space-y-1.5 lg:col-span-2">
                                <Label htmlFor="name">Product Name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Leather Wallet"
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="sku">SKU (optional)</Label>
                                <Input
                                    id="sku"
                                    dir="ltr"
                                    value={form.data.sku}
                                    onChange={(e) =>
                                        form.setData('sku', e.target.value)
                                    }
                                    placeholder="WL-001"
                                />
                                <InputError message={form.errors.sku} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="price_dzd">Price (DZD)</Label>
                                <Input
                                    id="price_dzd"
                                    type="number"
                                    min="0"
                                    step="1"
                                    dir="ltr"
                                    value={form.data.price_dzd}
                                    onChange={(e) =>
                                        form.setData(
                                            'price_dzd',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="2500"
                                    required
                                />
                                <InputError
                                    message={
                                        (form.errors as Record<string, string>)
                                            .price_minor
                                    }
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="initial_stock">
                                    Initial Stock
                                </Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="initial_stock"
                                        type="number"
                                        min="0"
                                        dir="ltr"
                                        value={form.data.initial_stock}
                                        onChange={(e) =>
                                            form.setData(
                                                'initial_stock',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <Button
                                        type="submit"
                                        disabled={form.processing}
                                    >
                                        <Plus className="size-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </form>
                )}

                {products.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No products yet"
                        description="Add your first product to start tracking inventory and creating COD orders."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Product
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        SKU
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Price
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Available
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Marketplace
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {products.map((item) => (
                                    <tr key={item.ulid}>
                                        <td className="px-4 py-3 font-medium text-foreground">
                                            {item.name}
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-muted-foreground"
                                        >
                                            {item.sku ?? '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <MoneyDisplay
                                                amountMinor={item.price_minor}
                                                currency={item.currency_code}
                                            />
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            <span className="font-medium text-foreground">
                                                {item.available_qty}
                                            </span>
                                            <span className="ms-1 text-xs text-muted-foreground">
                                                ({item.physical_qty} phys /{' '}
                                                {item.reserved_qty} res)
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={item.status}
                                                tone={
                                                    item.status === 'active'
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    item.is_marketplace_published
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    router.patch(
                                                        toggleMarketplace(
                                                            item.ulid,
                                                        ).url,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                {item.is_marketplace_published
                                                    ? 'Published'
                                                    : 'Publish'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Products', href: index() },
    ],
};
