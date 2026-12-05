import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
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
import { PublicLayout } from '@/layouts/public-layout';
import { checkout, index } from '@/routes/marketplace';

type MarketplaceShowProps = {
    product: {
        ulid: string;
        name: string;
        description: string | null;
        merchant_name: string;
        variants: Array<{
            id: number;
            name: string;
            price_minor: number;
            currency_code: string;
            available_qty: number;
        }>;
    };
    wilayas: Array<{ id: number; label: string }>;
};

export default function MarketplaceShow({
    product,
    wilayas,
}: MarketplaceShowProps) {
    const form = useForm({
        product_variant_id: product.variants[0]
            ? String(product.variants[0].id)
            : '',
        quantity: '1',
        customer_name: '',
        customer_phone: '',
        wilaya_id: wilayas[15] ? String(wilayas[15].id) : '',
        delivery_address: '',
    });

    const selectedVariant =
        product.variants.find(
            (v) => String(v.id) === form.data.product_variant_id,
        ) ?? product.variants[0];
    const qty = Math.max(1, Number.parseInt(form.data.quantity || '1', 10));
    const totalMinor = (selectedVariant?.price_minor ?? 0) * qty;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            product_variant_id: Number(data.product_variant_id),
            quantity: qty,
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            wilaya_id: Number(data.wilaya_id),
            delivery_address: data.delivery_address || null,
        }));
        form.post(checkout(product.ulid).url);
    };

    return (
        <PublicLayout>
            <Head title={`${product.name} — Souknet Marketplace`} />
            <div className="space-y-6">
                <Link
                    href={index().url}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" />
                    Back to Marketplace
                </Link>

                <div className="grid gap-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-6">
                        <div className="text-xs font-medium text-muted-foreground">
                            Sold by {product.merchant_name}
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                            {product.name}
                        </h1>
                        {selectedVariant && (
                            <div className="text-2xl font-semibold text-primary">
                                <MoneyDisplay
                                    amountMinor={selectedVariant.price_minor}
                                    currency={selectedVariant.currency_code}
                                />
                            </div>
                        )}
                        {product.description && (
                            <p className="text-sm whitespace-pre-line text-muted-foreground">
                                {product.description}
                            </p>
                        )}
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 rounded border border-border bg-card p-6 lg:col-span-6"
                    >
                        <h2 className="text-base font-semibold text-foreground">
                            Direct Merchant COD Checkout
                        </h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="customer_name">Full Name</Label>
                                <Input
                                    id="customer_name"
                                    value={form.data.customer_name}
                                    onChange={(e) =>
                                        form.setData(
                                            'customer_name',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={form.errors.customer_name}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="customer_phone">Phone</Label>
                                <Input
                                    id="customer_phone"
                                    dir="ltr"
                                    value={form.data.customer_phone}
                                    onChange={(e) =>
                                        form.setData(
                                            'customer_phone',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                <InputError
                                    message={form.errors.customer_phone}
                                />
                            </div>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="wilaya_id">Wilaya</Label>
                                <Select
                                    value={form.data.wilaya_id}
                                    onValueChange={(v) =>
                                        form.setData('wilaya_id', v)
                                    }
                                >
                                    <SelectTrigger id="wilaya_id">
                                        <SelectValue />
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
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="quantity">Quantity</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    min="1"
                                    max="50"
                                    dir="ltr"
                                    value={form.data.quantity}
                                    onChange={(e) =>
                                        form.setData('quantity', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={form.errors.quantity} />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="delivery_address">Address</Label>
                            <Input
                                id="delivery_address"
                                value={form.data.delivery_address}
                                onChange={(e) =>
                                    form.setData(
                                        'delivery_address',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                        <div className="flex items-center justify-between border-t border-border pt-4">
                            <div>
                                <div className="text-xs text-muted-foreground">
                                    Total COD
                                </div>
                                <div className="text-lg font-semibold text-foreground">
                                    <MoneyDisplay
                                        amountMinor={totalMinor}
                                        currency={
                                            selectedVariant?.currency_code ??
                                            'DZD'
                                        }
                                    />
                                </div>
                            </div>
                            <Button type="submit" disabled={form.processing}>
                                <ShoppingBag className="me-1.5 size-4" />
                                Place COD Order
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </PublicLayout>
    );
}
