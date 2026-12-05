import { Head, router } from '@inertiajs/react';
import { Boxes, Minus, Plus } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { adjust, index } from '@/routes/dashboard/inventory';

type InventoryRow = {
    id: number;
    product_name: string;
    variant_name: string;
    sku: string | null;
    physical_qty: number;
    reserved_qty: number;
    available_qty: number;
    damaged_qty: number;
};

type InventoryIndexProps = {
    items: InventoryRow[];
};

export default function InventoryIndex({ items }: InventoryIndexProps) {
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
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Inventory"
                    description="Transactional stock tracking. Available = Physical − Reserved."
                />

                {items.length === 0 ? (
                    <EmptyState
                        icon={Boxes}
                        title="No tracked inventory yet"
                        description="Create a product to initialize its inventory record."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Product / Variant
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        SKU
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Physical
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Reserved
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Available
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Damaged
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Quick Adjust
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {item.product_name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {item.variant_name}
                                            </div>
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-muted-foreground"
                                        >
                                            {item.sku ?? '—'}
                                        </td>
                                        <td className="px-4 py-3 text-end tabular-nums">
                                            {item.physical_qty}
                                        </td>
                                        <td className="px-4 py-3 text-end text-warning tabular-nums">
                                            {item.reserved_qty}
                                        </td>
                                        <td className="px-4 py-3 text-end font-semibold text-foreground tabular-nums">
                                            {item.available_qty}
                                        </td>
                                        <td className="px-4 py-3 text-end text-destructive tabular-nums">
                                            {item.damaged_qty}
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <div className="inline-flex items-center gap-1">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleQuickAdjust(
                                                            item.id,
                                                            -1,
                                                        )
                                                    }
                                                    disabled={
                                                        item.available_qty <= 0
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
                                                            item.id,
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
                                ))}
                            </tbody>
                        </table>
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
