import { Head, Link, router } from '@inertiajs/react';
import {
    Boxes,
    ChevronDown,
    ChevronRight,
    Minus,
    Package,
    Plus,
} from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { adjust, index } from '@/routes/dashboard/inventory';
import { edit as editProduct } from '@/routes/dashboard/products';

type VariantInventoryRow = {
    id: number;
    variant_name: string;
    sku: string | null;
    options: Record<string, string>;
    physical_qty: number;
    reserved_qty: number;
    available_qty: number;
    damaged_qty: number;
};

type ProductInventoryGroup = {
    ulid: string;
    name: string;
    category_name: string | null;
    image_url: string | null;
    total_physical: number;
    total_reserved: number;
    total_available: number;
    total_damaged: number;
    variants: VariantInventoryRow[];
};

type InventoryIndexProps = {
    products: ProductInventoryGroup[];
};

export default function InventoryIndex({ products }: InventoryIndexProps) {
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

    const toggleProduct = (ulid: string) => {
        setCollapsed((prev) => ({
            ...prev,
            [ulid]: !prev[ulid],
        }));
    };

    const handleQuickAdjust = (itemId: number, delta: number) => {
        router.post(
            adjust(itemId).url,
            { quantity_delta: delta },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Inventory" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Inventory"
                    description="Transactional stock tracking grouped by product and sub-product variants. Available = Physical − Reserved."
                />

                {products.length === 0 ? (
                    <EmptyState
                        icon={Boxes}
                        title="No tracked inventory yet"
                        description="Create a product to initialize its inventory record."
                    />
                ) : (
                    <div className="space-y-4">
                        {products.map((product) => {
                            const isCollapsed = Boolean(
                                collapsed[product.ulid],
                            );

                            return (
                                <div
                                    key={product.ulid}
                                    className="overflow-hidden rounded border border-border bg-card"
                                >
                                    {/* Parent Product Summary Row */}
                                    <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleProduct(product.ulid)
                                                }
                                                aria-expanded={!isCollapsed}
                                                aria-label={
                                                    isCollapsed
                                                        ? `Expand ${product.name}`
                                                        : `Collapse ${product.name}`
                                                }
                                                className="flex size-7 shrink-0 items-center justify-center rounded border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                                            >
                                                {isCollapsed ? (
                                                    <ChevronRight className="size-4 rtl:rotate-180" />
                                                ) : (
                                                    <ChevronDown className="size-4" />
                                                )}
                                            </button>

                                            {product.image_url ? (
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    className="size-10 shrink-0 rounded border border-border object-cover"
                                                />
                                            ) : (
                                                <div className="flex size-10 shrink-0 items-center justify-center rounded border border-border bg-secondary/50 text-muted-foreground">
                                                    <Package className="size-4" />
                                                </div>
                                            )}

                                            <div className="min-w-0">
                                                <Link
                                                    href={
                                                        editProduct(
                                                            product.ulid,
                                                        ).url
                                                    }
                                                    className="truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                                                >
                                                    {product.name}
                                                </Link>
                                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                                    {product.category_name && (
                                                        <span>
                                                            {
                                                                product.category_name
                                                            }
                                                        </span>
                                                    )}
                                                    {product.category_name && (
                                                        <span aria-hidden="true">
                                                            ·
                                                        </span>
                                                    )}
                                                    <span className="tabular-nums">
                                                        {
                                                            product.variants
                                                                .length
                                                        }{' '}
                                                        variant
                                                        {product.variants
                                                            .length === 1
                                                            ? ''
                                                            : 's'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Product Total Stock Counters */}
                                        <div className="flex flex-wrap items-center gap-5 text-xs">
                                            <div className="text-end">
                                                <div className="text-muted-foreground">
                                                    Physical
                                                </div>
                                                <div className="font-semibold text-foreground tabular-nums">
                                                    {product.total_physical}
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="text-muted-foreground">
                                                    Reserved
                                                </div>
                                                <div className="font-semibold text-warning tabular-nums">
                                                    {product.total_reserved}
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="text-muted-foreground">
                                                    Available
                                                </div>
                                                <div className="font-semibold text-primary tabular-nums">
                                                    {product.total_available}
                                                </div>
                                            </div>
                                            <div className="text-end">
                                                <div className="text-muted-foreground">
                                                    Damaged
                                                </div>
                                                <div className="font-semibold text-destructive tabular-nums">
                                                    {product.total_damaged}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Nested Sub-products / Variants Table */}
                                    {!isCollapsed && (
                                        <div className="overflow-x-auto border-t border-border bg-secondary/20">
                                            <table className="w-full border-collapse text-start text-sm">
                                                <thead>
                                                    <tr className="border-b border-border bg-secondary/40 text-xs font-medium text-muted-foreground">
                                                        <th className="py-2.5 ps-12 pe-4 text-start">
                                                            Sub-product /
                                                            Variant
                                                        </th>
                                                        <th className="px-4 py-2.5 text-start">
                                                            SKU
                                                        </th>
                                                        <th className="px-4 py-2.5 text-end">
                                                            Physical
                                                        </th>
                                                        <th className="px-4 py-2.5 text-end">
                                                            Reserved
                                                        </th>
                                                        <th className="px-4 py-2.5 text-end">
                                                            Available
                                                        </th>
                                                        <th className="px-4 py-2.5 text-end">
                                                            Damaged
                                                        </th>
                                                        <th className="px-4 py-2.5 text-end">
                                                            Quick Adjust
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-border">
                                                    {product.variants.map(
                                                        (variant) => (
                                                            <tr
                                                                key={variant.id}
                                                                className="bg-card/60"
                                                            >
                                                                <td className="py-3 ps-12 pe-4">
                                                                    <div className="font-medium text-foreground">
                                                                        {
                                                                            variant.variant_name
                                                                        }
                                                                    </div>
                                                                    {Object.keys(
                                                                        variant.options,
                                                                    ).length >
                                                                        0 && (
                                                                        <div className="mt-1 flex flex-wrap gap-1.5">
                                                                            {Object.entries(
                                                                                variant.options,
                                                                            ).map(
                                                                                ([
                                                                                    k,
                                                                                    v,
                                                                                ]) => (
                                                                                    <span
                                                                                        key={
                                                                                            k
                                                                                        }
                                                                                        className="rounded-[3px] border border-border bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground"
                                                                                    >
                                                                                        {
                                                                                            k
                                                                                        }
                                                                                        :{' '}
                                                                                        {
                                                                                            v
                                                                                        }
                                                                                    </span>
                                                                                ),
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td
                                                                    dir="ltr"
                                                                    className="px-4 py-3 text-xs text-muted-foreground"
                                                                >
                                                                    {variant.sku ??
                                                                        '—'}
                                                                </td>
                                                                <td className="px-4 py-3 text-end tabular-nums">
                                                                    {
                                                                        variant.physical_qty
                                                                    }
                                                                </td>
                                                                <td className="px-4 py-3 text-end text-warning tabular-nums">
                                                                    {
                                                                        variant.reserved_qty
                                                                    }
                                                                </td>
                                                                <td className="px-4 py-3 text-end font-semibold text-foreground tabular-nums">
                                                                    {
                                                                        variant.available_qty
                                                                    }
                                                                </td>
                                                                <td className="px-4 py-3 text-end text-destructive tabular-nums">
                                                                    {
                                                                        variant.damaged_qty
                                                                    }
                                                                </td>
                                                                <td className="px-4 py-3 text-end">
                                                                    <div className="inline-flex items-center gap-1">
                                                                        <Button
                                                                            variant="outline"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                handleQuickAdjust(
                                                                                    variant.id,
                                                                                    -1,
                                                                                )
                                                                            }
                                                                            disabled={
                                                                                variant.available_qty <=
                                                                                0
                                                                            }
                                                                            aria-label="Decrease stock by 1"
                                                                        >
                                                                            <Minus className="size-3.5" />
                                                                        </Button>
                                                                        <Button
                                                                            variant="outline"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                handleQuickAdjust(
                                                                                    variant.id,
                                                                                    10,
                                                                                )
                                                                            }
                                                                            aria-label="Receive 10 units"
                                                                        >
                                                                            <Plus className="me-1 size-3.5" />
                                                                            10
                                                                        </Button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

InventoryIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Inventory', href: index() },
    ],
};
