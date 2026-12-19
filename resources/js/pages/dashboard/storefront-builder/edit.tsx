import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    ExternalLink,
    Monitor,
    Save,
    ShoppingBag,
    Smartphone,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { activate, index, update } from '@/routes/dashboard/storefront-builder';
import { home as storefrontHome } from '@/routes/storefront';

export type StorefrontSections = {
    announcement: {
        enabled: boolean;
        text: string;
    };
    hero: {
        enabled: boolean;
        eyebrow: string;
        headline: string;
        subheadline: string;
        cta_label: string;
        alignment: 'start' | 'center';
    };
    trust_bar: {
        enabled: boolean;
        items: string[];
    };
    catalog: {
        enabled: boolean;
        title: string;
        columns: 2 | 3 | 4;
        show_description: boolean;
    };
    about: {
        enabled: boolean;
        title: string;
        body: string;
    };
};

type StorefrontBuilderEditProps = {
    design: {
        ulid: string;
        name: string;
        slug: string;
        is_active: boolean;
        theme_preset: string;
        primary_color: string;
        sections: StorefrontSections;
        views_count: number;
        orders_count: number;
        store_name: string;
        store_subdomain: string;
    };
    previewProducts: Array<{
        slug: string;
        name: string;
        description: string | null;
        image_url: string | null;
        price_minor: number;
        currency_code: string;
    }>;
};

const COLOR_SWATCHES = [
    '#365C48',
    '#1E293B',
    '#9A3412',
    '#1D4ED8',
    '#451A03',
    '#0F766E',
];

export default function StorefrontBuilderEdit({
    design,
    previewProducts,
}: StorefrontBuilderEditProps) {
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
    const [activeTab, setActiveTab] = useState<
        'theme' | 'hero' | 'catalog' | 'trust'
    >('hero');

    const form = useForm({
        name: design.name,
        theme_preset: design.theme_preset,
        primary_color: design.primary_color,
        sections: design.sections,
    });

    const sections = form.data.sections;

    const updateSection = <K extends keyof StorefrontSections>(
        key: K,
        patch: Partial<StorefrontSections[K]>,
    ) => {
        form.setData('sections', {
            ...sections,
            [key]: {
                ...sections[key],
                ...patch,
            },
        });
    };

    const handleSave = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        form.put(update(design.ulid).url, {
            preserveScroll: true,
        });
    };

    const liveTestUrl = `${storefrontHome(design.store_subdomain).url}?design=${design.slug}`;

    return (
        <>
            <Head title={`Edit ${design.name} — Storefront Builder`} />
            <form onSubmit={handleSave} className="flex flex-1 flex-col gap-4">
                {/* Top Builder Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-card px-4 py-3">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href={index().url}>
                                <ArrowLeft className="me-1 size-4" />
                                All Designs
                            </Link>
                        </Button>
                        <div className="h-4 w-px bg-border" />
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">
                                    {form.data.name || design.name}
                                </span>
                                <StatusBadge
                                    label={
                                        design.is_active ? 'Live' : 'Variant'
                                    }
                                    tone={
                                        design.is_active ? 'success' : 'neutral'
                                    }
                                />
                            </div>
                            <div className="text-xs text-muted-foreground tabular-nums">
                                {design.store_name} · {design.views_count} views
                                · {design.orders_count} orders
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded border border-border bg-secondary/40 p-0.5">
                            <button
                                type="button"
                                onClick={() => setViewport('desktop')}
                                className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-medium ${
                                    viewport === 'desktop'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                <Monitor className="size-3.5" />
                                Desktop
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewport('mobile')}
                                className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs font-medium ${
                                    viewport === 'mobile'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                <Smartphone className="size-3.5" />
                                Mobile
                            </button>
                        </div>

                        <Button variant="outline" size="sm" asChild>
                            <a
                                href={liveTestUrl}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink className="me-1.5 size-3.5" />
                                Open Live
                            </a>
                        </Button>

                        {!design.is_active && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    router.patch(
                                        activate(design.ulid).url,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                <CheckCircle2 className="me-1.5 size-3.5" />
                                Set Live
                            </Button>
                        )}

                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                        >
                            <Save className="me-1.5 size-3.5" />
                            {form.processing ? 'Saving...' : 'Save Design'}
                        </Button>
                    </div>
                </div>

                {/* Split-Screen Editor + Live Preview */}
                <div className="grid flex-1 gap-6 lg:grid-cols-12 lg:items-start">
                    {/* Left Controls */}
                    <div className="space-y-4 rounded border border-border bg-card p-5 lg:col-span-5">
                        <div className="grid grid-cols-4 gap-1 rounded border border-border bg-secondary/40 p-1 text-xs">
                            {(
                                [
                                    ['hero', 'Hero'],
                                    ['catalog', 'Catalog'],
                                    ['trust', 'Trust & Bio'],
                                    ['theme', 'Theme'],
                                ] as const
                            ).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setActiveTab(key)}
                                    className={`rounded-[3px] py-1.5 font-medium transition-colors ${
                                        activeTab === key
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {activeTab === 'theme' && (
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="design_name">
                                        Design Name
                                    </Label>
                                    <Input
                                        id="design_name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="theme_preset">
                                        Theme Preset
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

                                <div className="space-y-2">
                                    <Label>Accent Color</Label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {COLOR_SWATCHES.map((hex) => (
                                            <button
                                                key={hex}
                                                type="button"
                                                onClick={() =>
                                                    form.setData(
                                                        'primary_color',
                                                        hex,
                                                    )
                                                }
                                                style={{ backgroundColor: hex }}
                                                className={`size-7 rounded-[3px] border ${
                                                    form.data.primary_color ===
                                                    hex
                                                        ? 'border-foreground ring-2 ring-foreground/40'
                                                        : 'border-border'
                                                }`}
                                            />
                                        ))}
                                        <Input
                                            dir="ltr"
                                            value={form.data.primary_color}
                                            onChange={(e) =>
                                                form.setData(
                                                    'primary_color',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-28 font-mono text-xs"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'hero' && (
                            <div className="space-y-4">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                    <Checkbox
                                        checked={sections.announcement.enabled}
                                        onCheckedChange={(checked) =>
                                            updateSection('announcement', {
                                                enabled: checked === true,
                                            })
                                        }
                                    />
                                    Show Announcement Bar
                                </label>
                                {sections.announcement.enabled && (
                                    <Input
                                        value={sections.announcement.text}
                                        onChange={(e) =>
                                            updateSection('announcement', {
                                                text: e.target.value,
                                            })
                                        }
                                        placeholder="Free delivery on orders over 5,000 DZD"
                                    />
                                )}

                                <div className="border-t border-border pt-4">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                        <Checkbox
                                            checked={sections.hero.enabled}
                                            onCheckedChange={(checked) =>
                                                updateSection('hero', {
                                                    enabled: checked === true,
                                                })
                                            }
                                        />
                                        Show Hero Section
                                    </label>
                                </div>

                                {sections.hero.enabled && (
                                    <div className="space-y-3">
                                        <div className="space-y-1">
                                            <Label>Eyebrow Label</Label>
                                            <Input
                                                value={sections.hero.eyebrow}
                                                onChange={(e) =>
                                                    updateSection('hero', {
                                                        eyebrow: e.target.value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Hero Headline</Label>
                                            <Input
                                                value={sections.hero.headline}
                                                onChange={(e) =>
                                                    updateSection('hero', {
                                                        headline:
                                                            e.target.value,
                                                    })
                                                }
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Subheadline</Label>
                                            <Input
                                                value={
                                                    sections.hero.subheadline
                                                }
                                                onChange={(e) =>
                                                    updateSection('hero', {
                                                        subheadline:
                                                            e.target.value,
                                                    })
                                                }
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <Label>CTA Button Text</Label>
                                                <Input
                                                    value={
                                                        sections.hero.cta_label
                                                    }
                                                    onChange={(e) =>
                                                        updateSection('hero', {
                                                            cta_label:
                                                                e.target.value,
                                                        })
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <Label>Alignment</Label>
                                                <Select
                                                    value={
                                                        sections.hero.alignment
                                                    }
                                                    onValueChange={(v) =>
                                                        updateSection('hero', {
                                                            alignment: v as
                                                                | 'start'
                                                                | 'center',
                                                        })
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="start">
                                                            Start Aligned
                                                        </SelectItem>
                                                        <SelectItem value="center">
                                                            Centered
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'catalog' && (
                            <div className="space-y-4">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                    <Checkbox
                                        checked={sections.catalog.enabled}
                                        onCheckedChange={(checked) =>
                                            updateSection('catalog', {
                                                enabled: checked === true,
                                            })
                                        }
                                    />
                                    Show Product Catalog Section
                                </label>

                                <div className="space-y-1">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={sections.catalog.title}
                                        onChange={(e) =>
                                            updateSection('catalog', {
                                                title: e.target.value,
                                            })
                                        }
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label>Desktop Columns</Label>
                                    <Select
                                        value={String(sections.catalog.columns)}
                                        onValueChange={(v) =>
                                            updateSection('catalog', {
                                                columns: Number(v) as 2 | 3 | 4,
                                            })
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="2">
                                                2 Columns (Editorial)
                                            </SelectItem>
                                            <SelectItem value="3">
                                                3 Columns (Balanced)
                                            </SelectItem>
                                            <SelectItem value="4">
                                                4 Columns (Dense)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                    <Checkbox
                                        checked={
                                            sections.catalog.show_description
                                        }
                                        onCheckedChange={(checked) =>
                                            updateSection('catalog', {
                                                show_description:
                                                    checked === true,
                                            })
                                        }
                                    />
                                    Show short product descriptions on cards
                                </label>
                            </div>
                        )}

                        {activeTab === 'trust' && (
                            <div className="space-y-4">
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                    <Checkbox
                                        checked={sections.trust_bar.enabled}
                                        onCheckedChange={(checked) =>
                                            updateSection('trust_bar', {
                                                enabled: checked === true,
                                            })
                                        }
                                    />
                                    Show COD Trust Bar
                                </label>

                                {sections.trust_bar.enabled && (
                                    <div className="space-y-2">
                                        {sections.trust_bar.items.map(
                                            (item, idx) => (
                                                <Input
                                                    key={idx}
                                                    value={item}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...sections
                                                                .trust_bar
                                                                .items,
                                                        ];
                                                        next[idx] =
                                                            e.target.value;
                                                        updateSection(
                                                            'trust_bar',
                                                            { items: next },
                                                        );
                                                    }}
                                                />
                                            ),
                                        )}
                                    </div>
                                )}

                                <div className="border-t border-border pt-4">
                                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                        <Checkbox
                                            checked={sections.about.enabled}
                                            onCheckedChange={(checked) =>
                                                updateSection('about', {
                                                    enabled: checked === true,
                                                })
                                            }
                                        />
                                        Show Brand Story Banner
                                    </label>
                                </div>

                                {sections.about.enabled && (
                                    <div className="space-y-2">
                                        <Input
                                            value={sections.about.title}
                                            onChange={(e) =>
                                                updateSection('about', {
                                                    title: e.target.value,
                                                })
                                            }
                                            placeholder="About our brand"
                                        />
                                        <textarea
                                            rows={3}
                                            value={sections.about.body}
                                            onChange={(e) =>
                                                updateSection('about', {
                                                    body: e.target.value,
                                                })
                                            }
                                            className="w-full rounded border border-input bg-background px-3 py-2 text-sm text-foreground"
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right Live Interactive Preview */}
                    <div className="lg:col-span-7">
                        <div className="rounded border border-border bg-secondary/40 p-4">
                            <div
                                className={`mx-auto overflow-hidden rounded border border-border bg-background transition-all duration-300 ${
                                    viewport === 'mobile'
                                        ? 'max-w-[390px]'
                                        : 'w-full'
                                }`}
                            >
                                {/* Announcement Preview */}
                                {sections.announcement.enabled &&
                                    sections.announcement.text && (
                                        <div
                                            className="px-4 py-2 text-center text-xs font-medium text-white"
                                            style={{
                                                backgroundColor:
                                                    form.data.primary_color,
                                            }}
                                        >
                                            {sections.announcement.text}
                                        </div>
                                    )}

                                {/* Mock Store Header */}
                                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                                    <span className="text-sm font-semibold text-foreground">
                                        {design.store_name}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        COD Storefront
                                    </span>
                                </div>

                                <div className="space-y-6 p-5">
                                    {/* Hero Preview */}
                                    {sections.hero.enabled && (
                                        <div
                                            className={`rounded border border-border bg-card p-6 ${
                                                sections.hero.alignment ===
                                                'center'
                                                    ? 'text-center'
                                                    : 'text-start'
                                            }`}
                                        >
                                            {sections.hero.eyebrow && (
                                                <div
                                                    className="text-[11px] font-semibold uppercase"
                                                    style={{
                                                        color: form.data
                                                            .primary_color,
                                                    }}
                                                >
                                                    {sections.hero.eyebrow}
                                                </div>
                                            )}
                                            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                                                {sections.hero.headline}
                                            </h2>
                                            {sections.hero.subheadline && (
                                                <p className="mt-2 text-xs text-muted-foreground">
                                                    {sections.hero.subheadline}
                                                </p>
                                            )}
                                            {sections.hero.cta_label && (
                                                <div className="mt-4">
                                                    <span
                                                        className="inline-flex items-center rounded px-4 py-2 text-xs font-medium text-white"
                                                        style={{
                                                            backgroundColor:
                                                                form.data
                                                                    .primary_color,
                                                        }}
                                                    >
                                                        {
                                                            sections.hero
                                                                .cta_label
                                                        }
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Trust Bar Preview */}
                                    {sections.trust_bar.enabled && (
                                        <div className="grid gap-2 border-y border-border py-3 sm:grid-cols-3">
                                            {sections.trust_bar.items.map(
                                                (text, i) => (
                                                    <div
                                                        key={i}
                                                        className="flex items-center justify-center gap-1.5 text-xs font-medium text-foreground"
                                                    >
                                                        <CheckCircle2
                                                            className="size-3.5 shrink-0"
                                                            style={{
                                                                color: form.data
                                                                    .primary_color,
                                                            }}
                                                        />
                                                        <span>{text}</span>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    )}

                                    {/* Catalog Preview */}
                                    {sections.catalog.enabled && (
                                        <div className="space-y-3">
                                            <h3 className="text-sm font-semibold text-foreground">
                                                {sections.catalog.title}
                                            </h3>
                                            <div
                                                className={`grid gap-3 ${
                                                    viewport === 'mobile'
                                                        ? 'grid-cols-1'
                                                        : sections.catalog
                                                                .columns === 2
                                                          ? 'grid-cols-2'
                                                          : sections.catalog
                                                                  .columns === 4
                                                            ? 'grid-cols-4'
                                                            : 'grid-cols-3'
                                                }`}
                                            >
                                                {(previewProducts.length > 0
                                                    ? previewProducts
                                                    : [
                                                          {
                                                              slug: 'sample-1',
                                                              name: 'Sample Product',
                                                              description:
                                                                  'Add products to preview real items.',
                                                              image_url: null,
                                                              price_minor: 280000,
                                                              currency_code:
                                                                  'DZD',
                                                          },
                                                      ]
                                                ).map((p) => (
                                                    <div
                                                        key={p.slug}
                                                        className="overflow-hidden rounded border border-border bg-card"
                                                    >
                                                        <div className="flex aspect-[4/3] items-center justify-center border-b border-border bg-secondary/60">
                                                            {p.image_url ? (
                                                                <img
                                                                    src={
                                                                        p.image_url
                                                                    }
                                                                    alt={p.name}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <ShoppingBag className="size-6 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div className="p-2.5">
                                                            <div className="truncate text-xs font-semibold text-foreground">
                                                                {p.name}
                                                            </div>
                                                            {sections.catalog
                                                                .show_description &&
                                                                p.description && (
                                                                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                                                                        {
                                                                            p.description
                                                                        }
                                                                    </p>
                                                                )}
                                                            <div
                                                                className="mt-1.5 text-xs font-semibold"
                                                                style={{
                                                                    color: form
                                                                        .data
                                                                        .primary_color,
                                                                }}
                                                            >
                                                                <MoneyDisplay
                                                                    amountMinor={
                                                                        p.price_minor
                                                                    }
                                                                    currency={
                                                                        p.currency_code
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* About Preview */}
                                    {sections.about.enabled && (
                                        <div className="rounded border border-border bg-secondary/40 p-5">
                                            <h3 className="text-sm font-semibold text-foreground">
                                                {sections.about.title}
                                            </h3>
                                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                {sections.about.body}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </>
    );
}

StorefrontBuilderEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Storefront Builder', href: index() },
        { title: 'Edit Design', href: '#' },
    ],
};
