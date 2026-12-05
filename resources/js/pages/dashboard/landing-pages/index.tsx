import { Head, Link, router, useForm } from '@inertiajs/react';
import { ExternalLink, Globe, Megaphone, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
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
import { index, store, togglePublish } from '@/routes/dashboard/landing-pages';
import { show as publicLandingShow } from '@/routes/landing-pages';

type LandingPagesIndexProps = {
    pages: Array<{
        ulid: string;
        slug: string;
        title: string;
        headline: string;
        product_name: string;
        promo_price_minor: number | null;
        currency_code: string;
        is_published: boolean;
    }>;
    products: Array<{ id: number; name: string }>;
    canCreate: boolean;
};

export default function LandingPagesIndex({
    pages,
    products,
    canCreate,
}: LandingPagesIndexProps) {
    const form = useForm({
        product_id: products[0] ? String(products[0].id) : '',
        title: '',
        slug: '',
        headline: '',
        promo_price_dzd: '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const promoMinor = form.data.promo_price_dzd
            ? Math.max(
                  0,
                  Math.round(
                      Number.parseFloat(form.data.promo_price_dzd) * 100,
                  ),
              )
            : null;

        form.transform((data) => ({
            product_id: Number(data.product_id),
            title: data.title,
            slug: data.slug,
            headline: data.headline,
            promo_price_minor: promoMinor,
            is_published: true,
        }));

        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () =>
                form.reset('title', 'slug', 'headline', 'promo_price_dzd'),
        });
    };

    return (
        <>
            <Head title="Landing Pages" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Campaign Landing Pages"
                    description="Create focused single-product COD pages for social ads with UTM attribution feeding your central Orders."
                />

                {canCreate && (
                    <form
                        onSubmit={handleSubmit}
                        className="rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Create Campaign Landing Page
                        </h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            <div className="space-y-1.5">
                                <Label htmlFor="product_id">Product</Label>
                                <Select
                                    value={form.data.product_id}
                                    onValueChange={(v) =>
                                        form.setData('product_id', v)
                                    }
                                >
                                    <SelectTrigger id="product_id">
                                        <SelectValue placeholder="Select product" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {products.map((p) => (
                                            <SelectItem
                                                key={p.id}
                                                value={String(p.id)}
                                            >
                                                {p.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="title">Campaign Title</Label>
                                <Input
                                    id="title"
                                    value={form.data.title}
                                    onChange={(e) =>
                                        form.setData('title', e.target.value)
                                    }
                                    placeholder="Ramadan Offer"
                                    required
                                />
                                <InputError message={form.errors.title} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="slug">URL Slug</Label>
                                <Input
                                    id="slug"
                                    dir="ltr"
                                    value={form.data.slug}
                                    onChange={(e) =>
                                        form.setData('slug', e.target.value)
                                    }
                                    placeholder="ramadan-wallet-offer"
                                    required
                                />
                                <InputError message={form.errors.slug} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="headline">Hero Headline</Label>
                                <Input
                                    id="headline"
                                    value={form.data.headline}
                                    onChange={(e) =>
                                        form.setData('headline', e.target.value)
                                    }
                                    placeholder="Handcrafted Leather — Free Delivery"
                                    required
                                />
                                <InputError message={form.errors.headline} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="promo_price_dzd">
                                    Promo DZD (opt.)
                                </Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="promo_price_dzd"
                                        type="number"
                                        min="0"
                                        dir="ltr"
                                        value={form.data.promo_price_dzd}
                                        onChange={(e) =>
                                            form.setData(
                                                'promo_price_dzd',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1990"
                                    />
                                    <Button
                                        type="submit"
                                        disabled={
                                            form.processing ||
                                            products.length === 0
                                        }
                                    >
                                        <Plus className="size-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </form>
                )}

                {pages.length === 0 ? (
                    <EmptyState
                        icon={Megaphone}
                        title="No landing pages yet"
                        description="Launch a campaign landing page for Instagram, TikTok, or Facebook ads without building a full storefront."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Campaign
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Product
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Promo Price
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
                                {pages.map((lp) => (
                                    <tr key={lp.ulid}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {lp.title}
                                            </div>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground"
                                            >
                                                /lp/{lp.slug}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {lp.product_name}
                                        </td>
                                        <td className="px-4 py-3">
                                            {lp.promo_price_minor !== null ? (
                                                <MoneyDisplay
                                                    amountMinor={
                                                        lp.promo_price_minor
                                                    }
                                                    currency={lp.currency_code}
                                                />
                                            ) : (
                                                'Regular'
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    lp.is_published
                                                        ? 'Published'
                                                        : 'Draft'
                                                }
                                                tone={
                                                    lp.is_published
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <div className="inline-flex items-center gap-2">
                                                {lp.is_published && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={
                                                                publicLandingShow(
                                                                    lp.slug,
                                                                ).url
                                                            }
                                                        >
                                                            <ExternalLink className="me-1.5 size-3.5" />
                                                            Open
                                                        </Link>
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.patch(
                                                            togglePublish(
                                                                lp.slug,
                                                            ).url,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Globe className="me-1.5 size-3.5" />
                                                    {lp.is_published
                                                        ? 'Unpublish'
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

LandingPagesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Landing Pages', href: index() },
    ],
};
