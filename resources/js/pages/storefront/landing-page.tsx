import { Head, useForm } from '@inertiajs/react';
import { Check, ShoppingBag } from 'lucide-react';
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
import { checkout } from '@/routes/landing-pages';

type LandingPageProps = {
    landingPage: {
        slug: string;
        title: string;
        headline: string;
        subheadline: string | null;
        benefits: string[];
        regular_price_minor: number;
        effective_price_minor: number;
        currency_code: string;
        product_name: string;
        default_variant_id: number | null;
        organization_name: string;
    };
    utm: {
        utm_source: string | null;
        utm_medium: string | null;
        utm_campaign: string | null;
    };
    wilayas: Array<{ id: number; label: string }>;
};

export default function PublicLandingPage({
    landingPage,
    utm,
    wilayas,
}: LandingPageProps) {
    const form = useForm({
        quantity: '1',
        customer_name: '',
        customer_phone: '',
        wilaya_id: wilayas[15] ? String(wilayas[15].id) : '',
        delivery_address: '',
    });

    const qty = Math.max(1, Number.parseInt(form.data.quantity || '1', 10));
    const totalMinor = landingPage.effective_price_minor * qty;
    const hasPromo =
        landingPage.effective_price_minor < landingPage.regular_price_minor;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            quantity: qty,
            customer_name: data.customer_name,
            customer_phone: data.customer_phone,
            wilaya_id: Number(data.wilaya_id),
            delivery_address: data.delivery_address || null,
            ...utm,
        }));
        form.post(checkout(landingPage.slug).url);
    };

    return (
        <PublicLayout brandTitle={landingPage.organization_name}>
            <Head title={landingPage.title} />
            <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-6">
                    <div className="text-xs font-semibold tracking-wide text-primary uppercase">
                        {landingPage.product_name}
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                        {landingPage.headline}
                    </h1>
                    {landingPage.subheadline && (
                        <p className="text-base text-muted-foreground">
                            {landingPage.subheadline}
                        </p>
                    )}

                    <div className="flex items-baseline gap-3 pt-2">
                        <span className="text-3xl font-semibold text-primary">
                            <MoneyDisplay
                                amountMinor={landingPage.effective_price_minor}
                                currency={landingPage.currency_code}
                            />
                        </span>
                        {hasPromo && (
                            <span className="text-base text-muted-foreground line-through">
                                <MoneyDisplay
                                    amountMinor={
                                        landingPage.regular_price_minor
                                    }
                                    currency={landingPage.currency_code}
                                />
                            </span>
                        )}
                    </div>

                    {landingPage.benefits.length > 0 && (
                        <ul className="space-y-2 border-t border-border pt-4 text-sm">
                            {landingPage.benefits.map((benefit) => (
                                <li
                                    key={benefit}
                                    className="flex items-center gap-2 text-foreground"
                                >
                                    <Check className="size-4 text-primary" />
                                    <span>{benefit}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded border border-border bg-card p-6 lg:col-span-6"
                >
                    <h2 className="text-base font-semibold text-foreground">
                        Order Now — Cash on Delivery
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
                            <InputError message={form.errors.customer_name} />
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
                                placeholder="0550 12 34 56"
                                required
                            />
                            <InputError message={form.errors.customer_phone} />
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
                                form.setData('delivery_address', e.target.value)
                            }
                            placeholder="Commune, street..."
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
                                    currency={landingPage.currency_code}
                                />
                            </div>
                        </div>
                        <Button type="submit" disabled={form.processing}>
                            <ShoppingBag className="me-1.5 size-4" />
                            {form.processing
                                ? 'Submitting...'
                                : 'Place COD Order'}
                        </Button>
                    </div>
                </form>
            </div>
        </PublicLayout>
    );
}
