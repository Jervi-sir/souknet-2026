import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    ExternalLink,
    Eye,
    Palette,
    Pencil,
    Plus,
    ShoppingBag,
    TrendingUp,
} from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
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
import {
    activate,
    edit,
    index,
    store,
} from '@/routes/dashboard/storefront-builder';
import { index as storesIndex } from '@/routes/dashboard/stores';
import { home as storefrontHome } from '@/routes/storefront';

type StorefrontDesignRow = {
    ulid: string;
    name: string;
    slug: string;
    is_active: boolean;
    theme_preset: string;
    primary_color: string;
    store_name: string;
    store_subdomain: string;
    views_count: number;
    orders_count: number;
    conversion_rate: number;
    updated_at: string | null;
};

type StorefrontBuilderIndexProps = {
    designs: StorefrontDesignRow[];
    stores: Array<{
        id: number;
        ulid: string;
        name: string;
        subdomain: string;
    }>;
    activeStoreId: number | null;
    canManage: boolean;
};

const COLOR_SWATCHES = [
    { label: 'Forest', value: '#365C48' },
    { label: 'Slate', value: '#1E293B' },
    { label: 'Terracotta', value: '#9A3412' },
    { label: 'Navy', value: '#1D4ED8' },
    { label: 'Espresso', value: '#451A03' },
];

export default function StorefrontBuilderIndex({
    designs,
    stores,
    activeStoreId,
    canManage,
}: StorefrontBuilderIndexProps) {
    const defaultStoreId =
        activeStoreId !== null
            ? String(activeStoreId)
            : stores[0]
              ? String(stores[0].id)
              : '';

    const form = useForm({
        store_id: defaultStoreId,
        name: '',
        theme_preset: 'editorial',
        primary_color: '#365C48',
    });

    const handleCreate = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            store_id: Number(data.store_id),
        }));
        form.post(store().url, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Storefront Builder" />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title="Storefront Builder"
                    description="Create and compare multiple storefront designs per store. Share variant links (?design=slug) to test what drives the best COD traffic and conversion."
                />

                {stores.length === 0 ? (
                    <EmptyState
                        icon={Palette}
                        title="Create a store first"
                        description="You need at least one store before building custom storefront designs."
                        action={
                            <Button asChild>
                                <Link href={storesIndex().url}>
                                    Go to Stores
                                </Link>
                            </Button>
                        }
                    />
                ) : (
                    <>
                        {canManage && (
                            <form
                                onSubmit={handleCreate}
                                className="rounded border border-border bg-card p-5"
                            >
                                <h2 className="text-sm font-semibold text-foreground">
                                    Create New Storefront Design Variant
                                </h2>
                                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="store_id">Store</Label>
                                        <Select
                                            value={form.data.store_id}
                                            onValueChange={(v) =>
                                                form.setData('store_id', v)
                                            }
                                        >
                                            <SelectTrigger id="store_id">
                                                <SelectValue placeholder="Select store" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {stores.map((s) => (
                                                    <SelectItem
                                                        key={s.id}
                                                        value={String(s.id)}
                                                    >
                                                        {s.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError
                                            message={form.errors.store_id}
                                        />
                                    </div>

                                    <div className="space-y-1.5 lg:col-span-2">
                                        <Label htmlFor="name">
                                            Design Name
                                        </Label>
                                        <Input
                                            id="name"
                                            value={form.data.name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Ramadan Bold Hero / Clean Editorial"
                                            required
                                        />
                                        <InputError
                                            message={form.errors.name}
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="theme_preset">
                                            Preset
                                        </Label>
                                        <Select
                                            value={form.data.theme_preset}
                                            onValueChange={(v) =>
                                                form.setData('theme_preset', v)
                                            }
                                        >
                                            <SelectTrigger id="theme_preset">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="editorial">
                                                    Editorial
                                                </SelectItem>
                                                <SelectItem value="bold">
                                                    Bold Commerce
                                                </SelectItem>
                                                <SelectItem value="warm">
                                                    Warm Craft
                                                </SelectItem>
                                                <SelectItem value="minimal">
                                                    Minimal Clean
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-col justify-end space-y-1.5">
                                        <Label>Accent Color</Label>
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-1.5">
                                                {COLOR_SWATCHES.map((c) => (
                                                    <button
                                                        key={c.value}
                                                        type="button"
                                                        onClick={() =>
                                                            form.setData(
                                                                'primary_color',
                                                                c.value,
                                                            )
                                                        }
                                                        title={c.label}
                                                        style={{
                                                            backgroundColor:
                                                                c.value,
                                                        }}
                                                        className={`size-6 rounded-[3px] border transition-transform ${
                                                            form.data
                                                                .primary_color ===
                                                            c.value
                                                                ? 'scale-110 border-foreground ring-1 ring-foreground'
                                                                : 'border-border'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                            <Button
                                                type="submit"
                                                size="sm"
                                                className="ms-auto"
                                                disabled={form.processing}
                                            >
                                                <Plus className="me-1 size-4" />
                                                Create
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        )}

                        {designs.length === 0 ? (
                            <EmptyState
                                icon={Palette}
                                title="No custom storefront designs yet"
                                description="Create your first storefront design above to customize your hero, trust badges, product grid, and track traffic conversion."
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {designs.map((d) => {
                                    const variantUrl = `${storefrontHome(d.store_subdomain).url}?design=${d.slug}`;

                                    return (
                                        <div
                                            key={d.ulid}
                                            className={`flex flex-col justify-between rounded border bg-card p-5 transition-colors ${
                                                d.is_active
                                                    ? 'border-primary'
                                                    : 'border-border'
                                            }`}
                                        >
                                            <div className="space-y-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <span
                                                            className="size-4 shrink-0 rounded-[3px] border border-border"
                                                            style={{
                                                                backgroundColor:
                                                                    d.primary_color,
                                                            }}
                                                        />
                                                        <div>
                                                            <h3 className="text-sm font-semibold text-foreground">
                                                                {d.name}
                                                            </h3>
                                                            <div className="text-xs text-muted-foreground">
                                                                {d.store_name} ·{' '}
                                                                <span className="capitalize">
                                                                    {
                                                                        d.theme_preset
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <StatusBadge
                                                        label={
                                                            d.is_active
                                                                ? 'Live'
                                                                : 'Variant'
                                                        }
                                                        tone={
                                                            d.is_active
                                                                ? 'success'
                                                                : 'neutral'
                                                        }
                                                    />
                                                </div>

                                                {/* Traffic & Conversion Comparison Metrics */}
                                                <div className="grid grid-cols-3 gap-2 rounded border border-border bg-secondary/35 p-3 text-center">
                                                    <div>
                                                        <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                                                            <Eye className="size-3" />
                                                            Views
                                                        </div>
                                                        <div className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                                                            {d.views_count}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                                                            <ShoppingBag className="size-3" />
                                                            Orders
                                                        </div>
                                                        <div className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                                                            {d.orders_count}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                                                            <TrendingUp className="size-3" />
                                                            Conv.
                                                        </div>
                                                        <div className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
                                                            {d.conversion_rate}%
                                                        </div>
                                                    </div>
                                                </div>

                                                <div
                                                    dir="ltr"
                                                    className="truncate rounded bg-secondary/50 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground"
                                                >
                                                    {variantUrl}
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={
                                                                edit(d.ulid).url
                                                            }
                                                        >
                                                            <Pencil className="me-1.5 size-3.5" />
                                                            Customize
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        asChild
                                                    >
                                                        <a
                                                            href={variantUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                        >
                                                            <ExternalLink className="me-1 size-3.5" />
                                                            Test
                                                        </a>
                                                    </Button>
                                                </div>

                                                {!d.is_active && canManage && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            router.patch(
                                                                activate(d.ulid)
                                                                    .url,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <CheckCircle2 className="me-1.5 size-3.5" />
                                                        Set Live
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}

StorefrontBuilderIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Storefront Builder', href: index() },
    ],
};
