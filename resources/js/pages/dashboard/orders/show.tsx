import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Clock,
    Minus,
    Package,
    PackageCheck,
    Pencil,
    PhoneCall,
    Plus,
    Save,
    Trash2,
    X,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import { cancel, fulfillment, index, update } from '@/routes/dashboard/orders';
import { edit as editProduct } from '@/routes/dashboard/products';

type OrderItemRow = {
    id: number;
    product_id: number | null;
    product_ulid: string | null;
    product_variant_id: number | null;
    product_name: string;
    variant_name: string;
    sku: string | null;
    image_url: string | null;
    unit_price_minor: number;
    quantity: number;
    line_total_minor: number;
    currency_code: string;
};

type VariantOption = {
    id: number;
    product_id: number;
    product_name: string;
    variant_name: string;
    label: string;
    sku: string | null;
    price_minor: number;
    currency_code: string;
    image_url: string | null;
    available_qty: number;
};

type WilayaOption = {
    id: number;
    code: string;
    name_fr: string;
    label: string;
};

type CommuneOption = {
    id: number;
    wilaya_id: number;
    name_fr: string;
};

type OrderDetailProps = {
    order: {
        ulid: string;
        reference: string;
        source: string;
        store_name: string | null;
        status: string;
        confirmation_status: string;
        fulfillment_status: string;
        delivery_status: string;
        payment_status: string;
        customer_name: string;
        customer_phone: string;
        secondary_phone: string | null;
        customer_email: string | null;
        wilaya_id: number | null;
        wilaya_name: string | null;
        commune_id: number | null;
        commune_name: string | null;
        delivery_type: 'home' | 'desk' | (string & {});
        desk_name: string | null;
        delivery_address: string | null;
        subtotal_minor: number;
        discount_minor: number;
        delivery_fee_minor: number;
        total_minor: number;
        currency_code: string;
        notes: string | null;
        created_at: string | null;
        items: OrderItemRow[];
        timeline: Array<{
            id: number;
            event_type: string;
            summary: string;
            actor_name: string;
            created_at: string;
        }>;
    };
    canUpdate: boolean;
    canCancel: boolean;
    canFulfill: boolean;
    variants: VariantOption[];
    wilayas: WilayaOption[];
    communes: CommuneOption[];
};

type EditableCartLine = {
    product_variant_id: number;
    product_id: number | null;
    product_ulid: string | null;
    product_name: string;
    variant_name: string;
    sku: string | null;
    image_url: string | null;
    unit_price_minor: number;
    currency_code: string;
    quantity: number;
};

export default function OrderShow({
    order,
    canUpdate,
    canCancel,
    canFulfill,
    variants,
    wilayas,
    communes,
}: OrderDetailProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [addVariantId, setAddVariantId] = useState<string>(
        variants[0] ? String(variants[0].id) : '',
    );

    const buildInitialCart = (): EditableCartLine[] =>
        order.items
            .filter((item) => item.product_variant_id !== null)
            .map((item) => ({
                product_variant_id: item.product_variant_id as number,
                product_id: item.product_id,
                product_ulid: item.product_ulid,
                product_name: item.product_name,
                variant_name: item.variant_name,
                sku: item.sku,
                image_url: item.image_url,
                unit_price_minor: item.unit_price_minor,
                currency_code: item.currency_code,
                quantity: item.quantity,
            }));

    const [cartLines, setCartLines] =
        useState<EditableCartLine[]>(buildInitialCart);

    const form = useForm({
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        secondary_phone: order.secondary_phone ?? '',
        customer_email: order.customer_email ?? '',
        wilaya_id: order.wilaya_id ? String(order.wilaya_id) : '',
        commune_id: order.commune_id ? String(order.commune_id) : '',
        delivery_type: order.delivery_type === 'desk' ? 'desk' : 'home',
        desk_name: order.desk_name ?? '',
        delivery_address: order.delivery_address ?? '',
        delivery_fee_dzd: String(Math.round(order.delivery_fee_minor / 100)),
        discount_dzd: String(Math.round(order.discount_minor / 100)),
        notes: order.notes ?? '',
        items: [] as Array<{ product_variant_id: number; quantity: number }>,
    });

    const filteredCommunes = useMemo(() => {
        if (!form.data.wilaya_id) {
            return [];
        }
        const wid = Number.parseInt(form.data.wilaya_id, 10);
        return communes.filter((c) => c.wilaya_id === wid);
    }, [communes, form.data.wilaya_id]);

    const editSubtotalMinor = useMemo(
        () =>
            cartLines.reduce(
                (sum, line) => sum + line.unit_price_minor * line.quantity,
                0,
            ),
        [cartLines],
    );

    const editDeliveryFeeMinor = Math.max(
        0,
        Math.round(Number.parseFloat(form.data.delivery_fee_dzd || '0') * 100),
    );
    const editDiscountMinor = Math.max(
        0,
        Math.round(Number.parseFloat(form.data.discount_dzd || '0') * 100),
    );
    const editTotalMinor = Math.max(
        0,
        editSubtotalMinor - editDiscountMinor + editDeliveryFeeMinor,
    );

    const startEditing = () => {
        setCartLines(buildInitialCart());
        form.setData({
            customer_name: order.customer_name,
            customer_phone: order.customer_phone,
            secondary_phone: order.secondary_phone ?? '',
            customer_email: order.customer_email ?? '',
            wilaya_id: order.wilaya_id ? String(order.wilaya_id) : '',
            commune_id: order.commune_id ? String(order.commune_id) : '',
            delivery_type: order.delivery_type === 'desk' ? 'desk' : 'home',
            desk_name: order.desk_name ?? '',
            delivery_address: order.delivery_address ?? '',
            delivery_fee_dzd: String(
                Math.round(order.delivery_fee_minor / 100),
            ),
            discount_dzd: String(Math.round(order.discount_minor / 100)),
            notes: order.notes ?? '',
        });
        form.clearErrors();
        setIsEditing(true);
    };

    const handleQuantityChange = (variantId: number, delta: number) => {
        setCartLines((prev) =>
            prev.map((line) =>
                line.product_variant_id === variantId
                    ? { ...line, quantity: Math.max(1, line.quantity + delta) }
                    : line,
            ),
        );
    };

    const handleRemoveLine = (variantId: number) => {
        setCartLines((prev) =>
            prev.length <= 1
                ? prev
                : prev.filter((line) => line.product_variant_id !== variantId),
        );
    };

    const handleAddVariant = () => {
        const variant = variants.find((v) => String(v.id) === addVariantId);
        if (!variant) {
            return;
        }

        setCartLines((prev) => {
            const existing = prev.find(
                (l) => l.product_variant_id === variant.id,
            );
            if (existing) {
                return prev.map((l) =>
                    l.product_variant_id === variant.id
                        ? { ...l, quantity: l.quantity + 1 }
                        : l,
                );
            }
            return [
                ...prev,
                {
                    product_variant_id: variant.id,
                    product_id: variant.product_id,
                    product_ulid: null,
                    product_name: variant.product_name,
                    variant_name: variant.variant_name,
                    sku: variant.sku,
                    image_url: variant.image_url,
                    unit_price_minor: variant.price_minor,
                    currency_code: variant.currency_code,
                    quantity: 1,
                },
            ];
        });
    };

    const handleSaveOrder = () => {
        form.transform((data) => ({
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            secondary_phone: data.secondary_phone || null,
            customer_email: data.customer_email || null,
            wilaya_id: data.wilaya_id
                ? Number.parseInt(data.wilaya_id, 10)
                : null,
            commune_id: data.commune_id
                ? Number.parseInt(data.commune_id, 10)
                : null,
            delivery_type: data.delivery_type,
            desk_name: data.delivery_type === 'desk' ? data.desk_name : null,
            delivery_address: data.delivery_address || null,
            delivery_fee_minor: editDeliveryFeeMinor,
            discount_minor: editDiscountMinor,
            notes: data.notes || null,
            items: cartLines.map((line) => ({
                product_variant_id: line.product_variant_id,
                quantity: line.quantity,
            })),
        }));

        form.patch(update(order.ulid).url, {
            preserveScroll: true,
            onSuccess: () => setIsEditing(false),
        });
    };

    const handleFulfillment = (nextStatus: string) => {
        router.patch(
            fulfillment(order.ulid).url,
            { fulfillment_status: nextStatus },
            { preserveScroll: true },
        );
    };

    const handleCancel = () => {
        router.post(
            cancel(order.ulid).url,
            { reason: 'Cancelled by merchant' },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={order.reference} />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title={order.reference}
                    description={`Source: ${order.source}${order.store_name ? ` · Store: ${order.store_name}` : ''}`}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button asChild variant="outline" size="sm">
                                <a href={`tel:${order.customer_phone}`}>
                                    <PhoneCall className="me-1.5 size-4 text-emerald-600" />
                                    Quick Call
                                </a>
                            </Button>

                            {canUpdate && !isEditing && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={startEditing}
                                >
                                    <Pencil className="me-1.5 size-4" />
                                    Edit Order
                                </Button>
                            )}

                            {canUpdate && isEditing && (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsEditing(false)}
                                        disabled={form.processing}
                                    >
                                        <X className="me-1.5 size-4" />
                                        Cancel Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={handleSaveOrder}
                                        disabled={
                                            form.processing ||
                                            cartLines.length === 0
                                        }
                                    >
                                        <Save className="me-1.5 size-4" />
                                        Save Changes
                                    </Button>
                                </>
                            )}

                            {!isEditing &&
                                canFulfill &&
                                order.status === 'accepted' &&
                                order.fulfillment_status !== 'fulfilled' && (
                                    <Button
                                        size="sm"
                                        onClick={() =>
                                            handleFulfillment('fulfilled')
                                        }
                                    >
                                        <PackageCheck className="me-1.5 size-4" />
                                        Mark Dispatched
                                    </Button>
                                )}

                            {!isEditing &&
                                canCancel &&
                                order.status !== 'cancelled' &&
                                order.status !== 'completed' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleCancel}
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <XCircle className="me-1.5 size-4" />
                                        Cancel Order
                                    </Button>
                                )}
                        </div>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Commercial
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.status}
                                tone={
                                    order.status === 'cancelled'
                                        ? 'destructive'
                                        : 'success'
                                }
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Confirmation
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.confirmation_status}
                                tone="neutral"
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Fulfillment
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.fulfillment_status}
                                tone={
                                    order.fulfillment_status === 'fulfilled'
                                        ? 'success'
                                        : 'info'
                                }
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Delivery
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.delivery_status}
                                tone="neutral"
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3">
                        <div className="text-xs text-muted-foreground">
                            Payment (COD)
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={order.payment_status}
                                tone="warning"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <div className="overflow-x-auto rounded border border-border bg-card">
                            <table className="w-full border-collapse text-start text-sm">
                                <thead>
                                    <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                        <th className="px-4 py-3 text-start">
                                            Product
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Unit Price
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Qty
                                        </th>
                                        <th className="px-4 py-3 text-end">
                                            Line Total
                                        </th>
                                        {isEditing && (
                                            <th className="w-12 px-3 py-3 text-end" />
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {(isEditing ? cartLines : order.items).map(
                                        (item) => {
                                            const lineKey = isEditing
                                                ? (item as EditableCartLine)
                                                      .product_variant_id
                                                : (item as OrderItemRow).id;
                                            const lineTotal = isEditing
                                                ? item.unit_price_minor *
                                                  item.quantity
                                                : (item as OrderItemRow)
                                                      .line_total_minor;

                                            return (
                                                <tr key={lineKey}>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-muted">
                                                                {item.image_url ? (
                                                                    <img
                                                                        src={
                                                                            item.image_url
                                                                        }
                                                                        alt={
                                                                            item.product_name
                                                                        }
                                                                        className="size-full object-cover"
                                                                    />
                                                                ) : (
                                                                    <Package className="size-4 text-muted-foreground" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                {item.product_ulid ? (
                                                                    <Link
                                                                        href={
                                                                            editProduct(
                                                                                item.product_ulid,
                                                                            )
                                                                                .url
                                                                        }
                                                                        className="font-medium text-foreground hover:underline"
                                                                    >
                                                                        {
                                                                            item.product_name
                                                                        }
                                                                    </Link>
                                                                ) : (
                                                                    <div className="font-medium text-foreground">
                                                                        {
                                                                            item.product_name
                                                                        }
                                                                    </div>
                                                                )}
                                                                <div className="text-xs text-muted-foreground">
                                                                    {
                                                                        item.variant_name
                                                                    }
                                                                    {item.sku
                                                                        ? ` · ${item.sku}`
                                                                        : ''}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-end">
                                                        <MoneyDisplay
                                                            amountMinor={
                                                                item.unit_price_minor
                                                            }
                                                            currency={
                                                                item.currency_code
                                                            }
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3 text-end tabular-nums">
                                                        {isEditing ? (
                                                            <div className="inline-flex items-center gap-1 rounded border border-border bg-background p-0.5">
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-6"
                                                                    onClick={() =>
                                                                        handleQuantityChange(
                                                                            (
                                                                                item as EditableCartLine
                                                                            )
                                                                                .product_variant_id,
                                                                            -1,
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        item.quantity <=
                                                                        1
                                                                    }
                                                                >
                                                                    <Minus className="size-3" />
                                                                </Button>
                                                                <span className="min-w-6 text-center text-xs font-medium">
                                                                    {
                                                                        item.quantity
                                                                    }
                                                                </span>
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-6"
                                                                    onClick={() =>
                                                                        handleQuantityChange(
                                                                            (
                                                                                item as EditableCartLine
                                                                            )
                                                                                .product_variant_id,
                                                                            1,
                                                                        )
                                                                    }
                                                                >
                                                                    <Plus className="size-3" />
                                                                </Button>
                                                            </div>
                                                        ) : (
                                                            item.quantity
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-end font-medium">
                                                        <MoneyDisplay
                                                            amountMinor={
                                                                lineTotal
                                                            }
                                                            currency={
                                                                item.currency_code
                                                            }
                                                        />
                                                    </td>
                                                    {isEditing && (
                                                        <td className="px-3 py-3 text-end">
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-7 text-muted-foreground hover:text-destructive"
                                                                disabled={
                                                                    cartLines.length <=
                                                                    1
                                                                }
                                                                onClick={() =>
                                                                    handleRemoveLine(
                                                                        (
                                                                            item as EditableCartLine
                                                                        )
                                                                            .product_variant_id,
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        },
                                    )}
                                </tbody>
                            </table>

                            {isEditing && (
                                <div className="border-t border-border bg-secondary/10 p-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="min-w-[220px] flex-1">
                                            <Select
                                                value={addVariantId}
                                                onValueChange={setAddVariantId}
                                            >
                                                <SelectTrigger className="h-9">
                                                    <SelectValue placeholder="Select product / variant..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {variants.map((v) => (
                                                        <SelectItem
                                                            key={v.id}
                                                            value={String(v.id)}
                                                        >
                                                            {v.label} —{' '}
                                                            {Math.round(
                                                                v.price_minor /
                                                                    100,
                                                            )}{' '}
                                                            {v.currency_code} (
                                                            {v.available_qty}{' '}
                                                            avail)
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleAddVariant}
                                            disabled={!addVariantId}
                                        >
                                            <Plus className="me-1.5 size-4" />
                                            Add Product
                                        </Button>
                                    </div>
                                    <InputError
                                        message={form.errors.items}
                                        className="mt-2"
                                    />
                                </div>
                            )}

                            <div className="space-y-2 border-t border-border bg-secondary/20 p-4 text-sm">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Subtotal</span>
                                    <MoneyDisplay
                                        amountMinor={
                                            isEditing
                                                ? editSubtotalMinor
                                                : order.subtotal_minor
                                        }
                                        currency={order.currency_code}
                                    />
                                </div>

                                {isEditing ? (
                                    <div className="grid gap-3 pt-1 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="edit_delivery_fee"
                                                className="text-xs text-muted-foreground"
                                            >
                                                Delivery Fee (DZD)
                                            </Label>
                                            <Input
                                                id="edit_delivery_fee"
                                                type="number"
                                                min={0}
                                                value={
                                                    form.data.delivery_fee_dzd
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'delivery_fee_dzd',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label
                                                htmlFor="edit_discount"
                                                className="text-xs text-muted-foreground"
                                            >
                                                Discount (DZD)
                                            </Label>
                                            <Input
                                                id="edit_discount"
                                                type="number"
                                                min={0}
                                                value={form.data.discount_dzd}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'discount_dzd',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {order.discount_minor > 0 && (
                                            <div className="flex justify-between text-muted-foreground">
                                                <span>Discount</span>
                                                <span>
                                                    -
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            order.discount_minor
                                                        }
                                                        currency={
                                                            order.currency_code
                                                        }
                                                    />
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex justify-between text-muted-foreground">
                                            <span>Delivery Fee</span>
                                            <MoneyDisplay
                                                amountMinor={
                                                    order.delivery_fee_minor
                                                }
                                                currency={order.currency_code}
                                            />
                                        </div>
                                    </>
                                )}

                                <div className="flex justify-between border-t border-border pt-2 font-semibold text-foreground">
                                    <span>Total COD</span>
                                    <MoneyDisplay
                                        amountMinor={
                                            isEditing
                                                ? editTotalMinor
                                                : order.total_minor
                                        }
                                        currency={order.currency_code}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded border border-border bg-card p-5">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <Clock className="size-4 text-muted-foreground" />
                                Operational Timeline
                            </h2>
                            <ol className="mt-4 space-y-3 border-s border-border ps-4">
                                {order.timeline.map((event) => (
                                    <li key={event.id} className="text-sm">
                                        <div className="font-medium text-foreground">
                                            {event.summary}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {event.actor_name} ·{' '}
                                            <span dir="ltr">
                                                {event.created_at}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded border border-border bg-card p-5 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="font-semibold text-foreground">
                                    Customer & Delivery
                                </h2>
                                <Button
                                    asChild
                                    variant="secondary"
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                >
                                    <a href={`tel:${order.customer_phone}`}>
                                        <PhoneCall className="me-1 size-3.5 text-emerald-600" />
                                        Call
                                    </a>
                                </Button>
                            </div>

                            {isEditing ? (
                                <div className="mt-4 space-y-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_customer_name">
                                            Customer Name
                                        </Label>
                                        <Input
                                            id="edit_customer_name"
                                            value={form.data.customer_name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'customer_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={form.errors.customer_name}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_customer_phone">
                                            Phone 1
                                        </Label>
                                        <Input
                                            id="edit_customer_phone"
                                            dir="ltr"
                                            value={form.data.customer_phone}
                                            onChange={(e) =>
                                                form.setData(
                                                    'customer_phone',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={form.errors.customer_phone}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_secondary_phone">
                                            Phone 2 (Optional)
                                        </Label>
                                        <Input
                                            id="edit_secondary_phone"
                                            dir="ltr"
                                            value={form.data.secondary_phone}
                                            onChange={(e) =>
                                                form.setData(
                                                    'secondary_phone',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={
                                                form.errors.secondary_phone
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_wilaya">
                                            Wilaya
                                        </Label>
                                        <Select
                                            value={form.data.wilaya_id}
                                            onValueChange={(value) => {
                                                form.setData(
                                                    'wilaya_id',
                                                    value,
                                                );
                                                form.setData('commune_id', '');
                                            }}
                                        >
                                            <SelectTrigger id="edit_wilaya">
                                                <SelectValue placeholder="Select wilaya" />
                                            </SelectTrigger>
                                            <SelectContent>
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
                                        <InputError
                                            message={form.errors.wilaya_id}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_commune">
                                            Commune
                                        </Label>
                                        <Select
                                            value={form.data.commune_id}
                                            onValueChange={(value) =>
                                                form.setData(
                                                    'commune_id',
                                                    value,
                                                )
                                            }
                                            disabled={!form.data.wilaya_id}
                                        >
                                            <SelectTrigger id="edit_commune">
                                                <SelectValue placeholder="Select commune" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {filteredCommunes.map((c) => (
                                                    <SelectItem
                                                        key={c.id}
                                                        value={String(c.id)}
                                                    >
                                                        {c.name_fr}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError
                                            message={form.errors.commune_id}
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label>Delivery Type</Label>
                                        <Select
                                            value={form.data.delivery_type}
                                            onValueChange={(value) =>
                                                form.setData(
                                                    'delivery_type',
                                                    value,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="home">
                                                    Home Delivery
                                                </SelectItem>
                                                <SelectItem value="desk">
                                                    Stop Desk
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {form.data.delivery_type === 'desk' && (
                                        <div className="space-y-1">
                                            <Label htmlFor="edit_desk_name">
                                                Stop Desk
                                            </Label>
                                            <Input
                                                id="edit_desk_name"
                                                value={form.data.desk_name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'desk_name',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    )}

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_address">
                                            Address
                                        </Label>
                                        <Input
                                            id="edit_address"
                                            value={form.data.delivery_address}
                                            onChange={(e) =>
                                                form.setData(
                                                    'delivery_address',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <Label htmlFor="edit_notes">
                                            Notes
                                        </Label>
                                        <textarea
                                            id="edit_notes"
                                            rows={3}
                                            className="flex min-h-[76px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={form.data.notes}
                                            onChange={(e) =>
                                                form.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                </div>
                            ) : (
                                <dl className="mt-3 space-y-2.5">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Name
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {order.customer_name}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Phone
                                        </dt>
                                        <dd className="flex items-center justify-between gap-2">
                                            <span
                                                dir="ltr"
                                                className="font-medium text-foreground tabular-nums"
                                            >
                                                {order.customer_phone}
                                            </span>
                                            <a
                                                href={`tel:${order.customer_phone}`}
                                                className="text-xs font-medium text-emerald-600 hover:underline"
                                            >
                                                Call
                                            </a>
                                        </dd>
                                    </div>
                                    {order.secondary_phone && (
                                        <div>
                                            <dt className="text-xs text-muted-foreground">
                                                Phone 2
                                            </dt>
                                            <dd className="flex items-center justify-between gap-2">
                                                <span
                                                    dir="ltr"
                                                    className="font-medium text-foreground tabular-nums"
                                                >
                                                    {order.secondary_phone}
                                                </span>
                                                <a
                                                    href={`tel:${order.secondary_phone}`}
                                                    className="text-xs font-medium text-emerald-600 hover:underline"
                                                >
                                                    Call
                                                </a>
                                            </dd>
                                        </div>
                                    )}
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Location
                                        </dt>
                                        <dd className="text-foreground">
                                            {[
                                                order.wilaya_name,
                                                order.commune_name,
                                            ]
                                                .filter(Boolean)
                                                .join(' / ') || '—'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Delivery Mode
                                        </dt>
                                        <dd className="text-foreground">
                                            {order.delivery_type === 'desk'
                                                ? `Stop Desk${order.desk_name ? ` — ${order.desk_name}` : ''}`
                                                : 'Home Delivery'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Address
                                        </dt>
                                        <dd className="text-foreground">
                                            {order.delivery_address || '—'}
                                        </dd>
                                    </div>
                                    {order.notes && (
                                        <div>
                                            <dt className="text-xs text-muted-foreground">
                                                Notes
                                            </dt>
                                            <dd className="text-foreground">
                                                {order.notes}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

OrderShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Orders', href: index() },
        { title: 'Details', href: '#' },
    ],
};
