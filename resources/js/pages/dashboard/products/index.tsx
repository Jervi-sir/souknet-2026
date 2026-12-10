import { Head, Link, router } from '@inertiajs/react';
import { Package, Pencil, Plus } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import {
    create,
    edit,
    index,
    toggleMarketplace,
} from '@/routes/dashboard/products';

type ProductRow = {
    ulid: string;
    name: string;
    slug: string;
    category_name: string | null;
    status: string;
    is_marketplace_published: boolean;
    image_url: string | null;
    sku: string | null;
    price_minor: number;
    currency_code: string;
    variants_count: number;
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
    return (
        <>
            <Head title="Products" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Products"
                    description="Organization-owned catalog shared across your stores and order channels."
                    actions={
                        canCreate ? (
                            <Button asChild size="sm">
                                <Link href={create().url}>
                                    <Plus className="me-1.5 size-4" />
                                    Add Product
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                {products.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title="No products yet"
                        description="Create your first product with pricing, shipping weight, stock, and variants."
                        action={
                            canCreate ? (
                                <Button asChild size="sm">
                                    <Link href={create().url}>
                                        <Plus className="me-1.5 size-4" />
                                        Create Product
                                    </Link>
                                </Button>
                            ) : undefined
                        }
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
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {products.map((item) => (
                                    <tr key={item.ulid}>
                                        <td className="px-4 py-3 font-medium text-foreground">
                                            <Link
                                                href={edit(item.ulid).url}
                                                className="inline-flex items-center gap-3 hover:text-primary"
                                            >
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.name}
                                                        className="size-9 shrink-0 rounded border border-border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded border border-border bg-secondary/50 text-muted-foreground">
                                                        <Package className="size-4" />
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="font-medium hover:underline">
                                                        {item.name}
                                                    </div>
                                                    {(item.category_name ||
                                                        item.variants_count >
                                                            1) && (
                                                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-normal text-muted-foreground">
                                                            {item.category_name && (
                                                                <span>
                                                                    {
                                                                        item.category_name
                                                                    }
                                                                </span>
                                                            )}
                                                            {item.category_name &&
                                                                item.variants_count >
                                                                    1 && (
                                                                    <span>
                                                                        ·
                                                                    </span>
                                                                )}
                                                            {item.variants_count >
                                                                1 && (
                                                                <span>
                                                                    {
                                                                        item.variants_count
                                                                    }{' '}
                                                                    variants
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </Link>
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
                                            <div className="inline-flex items-center justify-end gap-2">
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant="outline"
                                                >
                                                    <Link
                                                        href={
                                                            edit(item.ulid).url
                                                        }
                                                    >
                                                        <Pencil className="size-3.5" />
                                                        Edit
                                                    </Link>
                                                </Button>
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
                                            </div>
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
