import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    Boxes,
    ExternalLink,
    ImageIcon,
    Layers,
    Plus,
    Save,
    ShoppingBag,
    Sparkles,
    Trash2,
    Upload,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { ProductThemePreview } from '@/components/souknet/product-theme-preview';
import {
    ProductThemesSelector,
    type ProductThemeOption,
} from '@/components/souknet/product-themes-selector';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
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
import { index as inventoryIndex } from '@/routes/dashboard/inventory';
import { index, store, update } from '@/routes/dashboard/products';
import { product as storefrontProduct } from '@/routes/storefront';

export type CategoryOption = {
    id: number;
    label: string;
};

export type EditableProduct = {
    ulid: string;
    name: string;
    slug: string;
    description: string;
    category_id: number | null;
    status: string;
    is_marketplace_published: boolean;
    track_inventory: boolean;
    allow_overselling: boolean;
    weight_grams: number | null;
    themes: string[];
    image_url: string | null;
    sku: string;
    price_minor: number;
    compare_at_price_minor: number | null;
    cost_price_minor: number | null;
    currency_code: string;
    physical_qty: number;
    reserved_qty: number;
    available_qty: number;
    variants: Array<{
        id: number;
        name: string;
        sku: string | null;
        price_minor: number;
        weight_grams: number | null;
        available_qty: number;
    }>;
    updated_at: string | null;
};

export type ProductFormProps = {
    product: EditableProduct | null;
    categories: CategoryOption[];
    statuses: string[];
    availableThemes: ProductThemeOption[];
    defaultCurrency: string;
};

type VariantDraft = {
    key: string;
    name: string;
    sku: string;
    price_dzd: string;
    compare_at_dzd: string;
    cost_dzd: string;
    weight_grams: string;
    initial_stock: string;
    options: Record<string, string>;
};

const STATUS_LABELS: Record<string, string> = {
    active: 'Active',
    draft: 'Draft',
    archived: 'Archived',
};

const toMinor = (dzd: string): number =>
    Math.max(0, Math.round(Number.parseFloat(dzd || '0') * 100));

const toNullableMinor = (dzd: string): number | null => {
    if (dzd.trim() === '') {
        return null;
    }
    const parsed = Number.parseFloat(dzd);
    return Number.isNaN(parsed) ? null : Math.max(0, Math.round(parsed * 100));
};

const toNullableInt = (val: string): number | null => {
    if (val.trim() === '') {
        return null;
    }
    const parsed = Number.parseInt(val, 10);
    return Number.isNaN(parsed) ? null : Math.max(0, parsed);
};

const minorToInput = (minor: number | null | undefined): string =>
    minor !== null && minor !== undefined
        ? String(Math.round(minor / 100))
        : '';

export default function ProductFormPage({
    product,
    categories,
    statuses,
    availableThemes,
    defaultCurrency,
}: ProductFormProps) {
    const { tenancy } = usePage().props;
    const currentStore = tenancy.currentStore;
    const isEditing = product !== null;
    const currency = product?.currency_code ?? defaultCurrency;
    const quickBuyBaseUrl =
        isEditing && product && currentStore
            ? storefrontProduct({
                  subdomain: currentStore.subdomain,
                  productSlug: product.slug,
              }).url
            : null;

    const [hasVariants, setHasVariants] = useState(false);
    const [optionOneName, setOptionOneName] = useState('Size');
    const [optionOneValues, setOptionOneValues] = useState('S, M, L');
    const [optionTwoName, setOptionTwoName] = useState('Color');
    const [optionTwoValues, setOptionTwoValues] = useState('');
    const [variants, setVariants] = useState<VariantDraft[]>([]);

    const form = useForm({
        name: product?.name ?? '',
        description: product?.description ?? '',
        category_id: product?.category_id ? String(product.category_id) : '',
        status: product?.status ?? 'active',
        sku: product?.sku ?? '',
        price_dzd: product ? minorToInput(product.price_minor) : '',
        compare_at_dzd: minorToInput(product?.compare_at_price_minor),
        cost_dzd: minorToInput(product?.cost_price_minor),
        weight_grams:
            product?.weight_grams !== null &&
            product?.weight_grams !== undefined
                ? String(product.weight_grams)
                : '',
        initial_stock: '10',
        track_inventory: product?.track_inventory ?? true,
        allow_overselling: product?.allow_overselling ?? false,
        is_marketplace_published: product?.is_marketplace_published ?? false,
        themes: product?.themes ?? ['editorial'],
        image: null as File | null,
        remove_image: false,
    });

    const localPreviewUrl = useMemo(() => {
        if (!form.data.image) {
            return null;
        }
        return URL.createObjectURL(form.data.image);
    }, [form.data.image]);

    useEffect(() => {
        return () => {
            if (localPreviewUrl) {
                URL.revokeObjectURL(localPreviewUrl);
            }
        };
    }, [localPreviewUrl]);

    const displayedImageUrl =
        localPreviewUrl ??
        (form.data.remove_image ? null : (product?.image_url ?? null));

    const basePriceMinor = toMinor(form.data.price_dzd);
    const baseCostMinor = toNullableMinor(form.data.cost_dzd);
    const profitMinor =
        baseCostMinor !== null ? basePriceMinor - baseCostMinor : null;
    const marginPercent =
        profitMinor !== null && basePriceMinor > 0
            ? Math.round((profitMinor / basePriceMinor) * 100)
            : null;
    const baseWeightGrams = toNullableInt(form.data.weight_grams);

    const makeVariantSku = (baseSku: string, suffix: string): string => {
        if (baseSku.trim() === '') {
            return '';
        }
        const cleaned = suffix
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        return cleaned ? `${baseSku.trim().toUpperCase()}-${cleaned}` : '';
    };

    const handleGenerateVariants = () => {
        const vals1 = optionOneValues
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);
        const vals2 = optionTwoValues
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean);

        const name1 = optionOneName.trim() || 'Option 1';
        const name2 = optionTwoName.trim() || 'Option 2';

        const generated: VariantDraft[] = [];

        if (vals1.length > 0 && vals2.length > 0) {
            for (const v1 of vals1) {
                for (const v2 of vals2) {
                    generated.push({
                        key: `${v1}-${v2}-${Date.now()}-${generated.length}`,
                        name: `${v1} / ${v2}`,
                        sku: makeVariantSku(form.data.sku, `${v1}-${v2}`),
                        price_dzd: form.data.price_dzd || '0',
                        compare_at_dzd: form.data.compare_at_dzd,
                        cost_dzd: form.data.cost_dzd,
                        weight_grams: form.data.weight_grams,
                        initial_stock: form.data.initial_stock || '0',
                        options: { [name1]: v1, [name2]: v2 },
                    });
                }
            }
        } else if (vals1.length > 0) {
            for (const v1 of vals1) {
                generated.push({
                    key: `${v1}-${Date.now()}-${generated.length}`,
                    name: v1,
                    sku: makeVariantSku(form.data.sku, v1),
                    price_dzd: form.data.price_dzd || '0',
                    compare_at_dzd: form.data.compare_at_dzd,
                    cost_dzd: form.data.cost_dzd,
                    weight_grams: form.data.weight_grams,
                    initial_stock: form.data.initial_stock || '0',
                    options: { [name1]: v1 },
                });
            }
        }

        if (generated.length > 0) {
            setVariants(generated);
        }
    };

    const handleAddVariant = () => {
        setVariants((prev) => [
            ...prev,
            {
                key: `custom-${Date.now()}-${prev.length}`,
                name: `Variant ${prev.length + 1}`,
                sku: makeVariantSku(form.data.sku, `V${prev.length + 1}`),
                price_dzd: form.data.price_dzd || '0',
                compare_at_dzd: form.data.compare_at_dzd,
                cost_dzd: form.data.cost_dzd,
                weight_grams: form.data.weight_grams,
                initial_stock: form.data.initial_stock || '0',
                options: {},
            },
        ]);
    };

    const updateVariantField = <K extends keyof VariantDraft>(
        key: string,
        field: K,
        value: VariantDraft[K],
    ) => {
        setVariants((prev) =>
            prev.map((item) =>
                item.key === key ? { ...item, [field]: value } : item,
            ),
        );
    };

    const removeVariant = (key: string) => {
        setVariants((prev) => prev.filter((item) => item.key !== key));
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (isEditing && product) {
            form.transform(() => ({
                _method: 'PATCH',
                name: form.data.name,
                description: form.data.description,
                category_id: form.data.category_id
                    ? Number(form.data.category_id)
                    : null,
                sku: form.data.sku || null,
                price_minor: basePriceMinor,
                compare_at_price_minor: toNullableMinor(
                    form.data.compare_at_dzd,
                ),
                cost_price_minor: baseCostMinor,
                weight_grams: baseWeightGrams,
                status: form.data.status,
                is_marketplace_published: form.data.is_marketplace_published
                    ? '1'
                    : '0',
                track_inventory: form.data.track_inventory ? '1' : '0',
                allow_overselling: form.data.allow_overselling ? '1' : '0',
                themes: form.data.themes,
                image: form.data.image,
                remove_image: form.data.remove_image ? '1' : '0',
            }));

            form.post(update(product.ulid).url, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    form.setData('image', null);
                    form.setData('remove_image', false);
                },
            });
            return;
        }

        const serializedVariants =
            hasVariants && variants.length > 0
                ? variants.map((v) => ({
                      name: v.name.trim() || 'Variant',
                      sku: v.sku.trim() || null,
                      price_minor: toMinor(v.price_dzd),
                      compare_at_price_minor: toNullableMinor(v.compare_at_dzd),
                      cost_price_minor: toNullableMinor(v.cost_dzd),
                      weight_grams: toNullableInt(v.weight_grams),
                      initial_stock: Math.max(
                          0,
                          Number.parseInt(v.initial_stock || '0', 10),
                      ),
                      options: v.options,
                      is_active: true,
                  }))
                : [];

        const effectiveBasePriceMinor =
            serializedVariants.length > 0
                ? serializedVariants[0].price_minor
                : basePriceMinor;

        form.transform(() => ({
            name: form.data.name,
            description: form.data.description || null,
            category_id: form.data.category_id
                ? Number(form.data.category_id)
                : null,
            status: form.data.status,
            sku: serializedVariants.length > 0 ? null : form.data.sku || null,
            price_minor: effectiveBasePriceMinor,
            compare_at_price_minor: toNullableMinor(form.data.compare_at_dzd),
            cost_price_minor: baseCostMinor,
            weight_grams: baseWeightGrams,
            initial_stock:
                serializedVariants.length > 0
                    ? 0
                    : Math.max(
                          0,
                          Number.parseInt(form.data.initial_stock || '0', 10),
                      ),
            track_inventory: form.data.track_inventory ? '1' : '0',
            allow_overselling: form.data.allow_overselling ? '1' : '0',
            is_marketplace_published: form.data.is_marketplace_published
                ? '1'
                : '0',
            themes: form.data.themes,
            image: form.data.image,
            redirect_to: 'index',
            ...(serializedVariants.length > 0
                ? { variants: serializedVariants }
                : {}),
        }));

        form.post(store().url, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const formErrors = form.errors as Record<string, string | undefined>;

    return (
        <>
            <Head
                title={isEditing ? `Edit ${product.name}` : 'Create Product'}
            />
            <div className="flex flex-1 flex-col">
                <SettingsCard
                    title={isEditing ? 'Edit product' : 'Create product'}
                    description={
                        isEditing
                            ? product.updated_at
                                ? `Slug: ${product.slug} · Last updated ${product.updated_at}`
                                : `Slug: ${product.slug}`
                            : 'Add a product with category, pricing, shipping weight, stock rules, and optional sub-product variants.'
                    }
                    backHref={index().url}
                    backLabel="Back to Products"
                    headerAside={
                        isEditing ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge
                                    label={product.status}
                                    tone={
                                        product.status === 'active'
                                            ? 'success'
                                            : 'neutral'
                                    }
                                />
                                {quickBuyBaseUrl && (
                                    <Button asChild variant="outline" size="sm">
                                        <a
                                            href={`${quickBuyBaseUrl}?theme=${encodeURIComponent(form.data.themes[0] ?? 'editorial')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <ShoppingBag className="me-1.5 size-3.5 text-primary" />
                                            Preview Quick Cart
                                            <ExternalLink className="ms-1.5 size-3" />
                                        </a>
                                    </Button>
                                )}
                            </div>
                        ) : undefined
                    }
                    onSubmit={handleSubmit}
                    footer={
                        <>
                            <Button asChild variant="outline">
                                <Link href={index().url}>Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {isEditing ? (
                                    <Save className="me-1.5 size-4" />
                                ) : (
                                    <Plus className="me-1.5 size-4" />
                                )}
                                {form.processing
                                    ? isEditing
                                        ? 'Saving...'
                                        : 'Creating...'
                                    : isEditing
                                      ? 'Save changes'
                                      : 'Create product'}
                            </Button>
                        </>
                    }
                >
                    {/* Section 1: Product Information */}
                    <SettingsSection
                        title="Product information"
                        description="Core title, description, category, status, and cover image shown across storefronts and the marketplace."
                    >
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <label
                                    htmlFor="product-image"
                                    className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded border border-border bg-secondary/40 text-muted-foreground transition-colors hover:bg-secondary"
                                >
                                    {displayedImageUrl ? (
                                        <img
                                            src={displayedImageUrl}
                                            alt={form.data.name || 'Preview'}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <ImageIcon className="size-5 opacity-60" />
                                    )}
                                </label>
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-foreground">
                                        Product image
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <label
                                            htmlFor="product-image"
                                            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                                        >
                                            <Upload className="size-3.5" />
                                            {displayedImageUrl
                                                ? 'Replace image'
                                                : 'Upload image (max 2MB)'}
                                        </label>
                                        {displayedImageUrl && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    form.setData('image', null);
                                                    if (isEditing) {
                                                        form.setData(
                                                            'remove_image',
                                                            true,
                                                        );
                                                    }
                                                }}
                                                className="text-xs text-destructive hover:underline"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        id="product-image"
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const file =
                                                e.target.files?.[0] ?? null;
                                            form.setData('image', file);
                                            if (file) {
                                                form.setData(
                                                    'remove_image',
                                                    false,
                                                );
                                            }
                                        }}
                                    />
                                    <InputError message={formErrors.image} />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="name">Product Name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Handcrafted Leather Jacket"
                                    required
                                />
                                <InputError message={formErrors.name} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="description">Description</Label>
                                <textarea
                                    id="description"
                                    rows={4}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Highlight materials, sizing details, delivery speed, or COD guarantees..."
                                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                                />
                                <InputError message={formErrors.description} />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="category_id">
                                        Category
                                    </Label>
                                    <Select
                                        value={form.data.category_id}
                                        onValueChange={(value) =>
                                            form.setData('category_id', value)
                                        }
                                    >
                                        <SelectTrigger id="category_id">
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((cat) => (
                                                <SelectItem
                                                    key={cat.id}
                                                    value={String(cat.id)}
                                                >
                                                    {cat.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={formErrors.category_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="status">Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(value) =>
                                            form.setData('status', value)
                                        }
                                    >
                                        <SelectTrigger id="status">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statuses.map((status) => (
                                                <SelectItem
                                                    key={status}
                                                    value={status}
                                                >
                                                    {STATUS_LABELS[status] ??
                                                        status}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={formErrors.status} />
                                </div>
                            </div>
                        </div>
                    </SettingsSection>

                    {/* Section 2: Pricing & Margin */}
                    <SettingsSection
                        title="Pricing & margin"
                        description="Set the selling price, optional compare-at price for promotions, and unit cost to estimate COD margin."
                    >
                        <div className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="price_dzd">
                                        Price ({currency})
                                    </Label>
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
                                        placeholder="3500"
                                        required={
                                            isEditing ||
                                            !hasVariants ||
                                            variants.length === 0
                                        }
                                    />
                                    <InputError
                                        message={formErrors.price_minor}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="compare_at_dzd">
                                        Compare-at Price
                                    </Label>
                                    <Input
                                        id="compare_at_dzd"
                                        type="number"
                                        min="0"
                                        step="1"
                                        dir="ltr"
                                        value={form.data.compare_at_dzd}
                                        onChange={(e) =>
                                            form.setData(
                                                'compare_at_dzd',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="4500"
                                    />
                                    <InputError
                                        message={
                                            formErrors.compare_at_price_minor
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="cost_dzd">
                                        Cost per Item
                                    </Label>
                                    <Input
                                        id="cost_dzd"
                                        type="number"
                                        min="0"
                                        step="1"
                                        dir="ltr"
                                        value={form.data.cost_dzd}
                                        onChange={(e) =>
                                            form.setData(
                                                'cost_dzd',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1800"
                                    />
                                    <InputError
                                        message={formErrors.cost_price_minor}
                                    />
                                </div>
                            </div>

                            {profitMinor !== null && (
                                <div className="flex flex-wrap items-center gap-4 rounded border border-border bg-secondary/40 px-4 py-2.5 text-xs">
                                    <span className="text-muted-foreground">
                                        Estimated profit:{' '}
                                        <strong className="text-foreground">
                                            <MoneyDisplay
                                                amountMinor={profitMinor}
                                                currency={currency}
                                            />
                                        </strong>
                                    </span>
                                    {marginPercent !== null && (
                                        <span className="text-muted-foreground">
                                            Margin:{' '}
                                            <strong className="text-primary">
                                                {marginPercent}%
                                            </strong>
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </SettingsSection>

                    {/* Section 3: Inventory & Shipping */}
                    <SettingsSection
                        title="Inventory & shipping"
                        description="Default SKU, stock tracking, package weight for Algerian delivery carriers, and reservation rules."
                    >
                        <div className="space-y-4">
                            {isEditing && product && (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-secondary/30 p-3.5">
                                    <div className="flex flex-wrap items-center gap-5 text-xs">
                                        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                            <Boxes className="size-4 text-muted-foreground" />
                                            Stock Ledger
                                        </span>
                                        <span>
                                            Physical:{' '}
                                            <strong className="tabular-nums">
                                                {product.physical_qty}
                                            </strong>
                                        </span>
                                        <span>
                                            Reserved:{' '}
                                            <strong className="tabular-nums">
                                                {product.reserved_qty}
                                            </strong>
                                        </span>
                                        <span>
                                            Available:{' '}
                                            <strong className="text-primary tabular-nums">
                                                {product.available_qty}
                                            </strong>
                                        </span>
                                    </div>
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={inventoryIndex().url}>
                                            Adjust Stock
                                        </Link>
                                    </Button>
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="sku">
                                        Base SKU (optional)
                                    </Label>
                                    <Input
                                        id="sku"
                                        dir="ltr"
                                        value={form.data.sku}
                                        onChange={(e) =>
                                            form.setData('sku', e.target.value)
                                        }
                                        placeholder="JKT-001"
                                    />
                                    <InputError message={formErrors.sku} />
                                </div>

                                {!isEditing && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="initial_stock">
                                            Initial Stock
                                        </Label>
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
                                            disabled={
                                                hasVariants &&
                                                variants.length > 0
                                            }
                                        />
                                        <InputError
                                            message={formErrors.initial_stock}
                                        />
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="weight_grams">
                                        Weight (grams)
                                    </Label>
                                    <Input
                                        id="weight_grams"
                                        type="number"
                                        min="0"
                                        dir="ltr"
                                        value={form.data.weight_grams}
                                        onChange={(e) =>
                                            form.setData(
                                                'weight_grams',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="500"
                                    />
                                    {baseWeightGrams !== null &&
                                        baseWeightGrams >= 1000 && (
                                            <p
                                                dir="ltr"
                                                className="text-xs text-muted-foreground"
                                            >
                                                {(
                                                    baseWeightGrams / 1000
                                                ).toFixed(2)}{' '}
                                                kg
                                            </p>
                                        )}
                                    <InputError
                                        message={formErrors.weight_grams}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="flex cursor-pointer items-start gap-3 rounded border border-border p-3 transition-colors hover:bg-secondary/30">
                                    <Checkbox
                                        checked={form.data.track_inventory}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'track_inventory',
                                                checked === true,
                                            )
                                        }
                                        className="mt-0.5"
                                    />
                                    <div className="space-y-0.5">
                                        <span className="text-sm font-medium text-foreground">
                                            Track inventory
                                        </span>
                                        <p className="text-xs text-muted-foreground">
                                            Reserve stock automatically on COD
                                            orders.
                                        </p>
                                    </div>
                                </label>

                                <label className="flex cursor-pointer items-start gap-3 rounded border border-border p-3 transition-colors hover:bg-secondary/30">
                                    <Checkbox
                                        checked={form.data.allow_overselling}
                                        onCheckedChange={(checked) =>
                                            form.setData(
                                                'allow_overselling',
                                                checked === true,
                                            )
                                        }
                                        className="mt-0.5"
                                    />
                                    <div className="space-y-0.5">
                                        <span className="text-sm font-medium text-foreground">
                                            Allow overselling
                                        </span>
                                        <p className="text-xs text-muted-foreground">
                                            Continue accepting orders at zero
                                            stock.
                                        </p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    </SettingsSection>

                    {/* Section 4: Variants (Sub-products) */}
                    {(!isEditing || (product?.variants.length ?? 0) > 1) && (
                        <SettingsSection
                            title="Variants (Sub-products)"
                            description={
                                isEditing
                                    ? 'Active sub-product variants and their current available stock.'
                                    : 'Create multiple options like Size or Color, each with its own SKU, price, weight, and independent stock.'
                            }
                        >
                            {isEditing && product ? (
                                <div className="overflow-x-auto rounded border border-border">
                                    <table className="w-full border-collapse text-start text-xs">
                                        <thead>
                                            <tr className="border-b border-border bg-secondary/40 text-muted-foreground">
                                                <th className="px-3 py-2 text-start">
                                                    Variant
                                                </th>
                                                <th className="px-3 py-2 text-start">
                                                    SKU
                                                </th>
                                                <th className="px-3 py-2 text-start">
                                                    Price
                                                </th>
                                                <th className="px-3 py-2 text-end">
                                                    Available
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {product.variants.map((v) => (
                                                <tr key={v.id}>
                                                    <td className="px-3 py-2 font-medium text-foreground">
                                                        {v.name}
                                                    </td>
                                                    <td
                                                        dir="ltr"
                                                        className="px-3 py-2 text-muted-foreground"
                                                    >
                                                        {v.sku ?? '—'}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <MoneyDisplay
                                                            amountMinor={
                                                                v.price_minor
                                                            }
                                                            currency={currency}
                                                        />
                                                    </td>
                                                    <td className="px-3 py-2 text-end tabular-nums">
                                                        {v.available_qty}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <label className="flex cursor-pointer items-start gap-3 rounded border border-border bg-secondary/30 p-3.5">
                                        <Checkbox
                                            checked={hasVariants}
                                            onCheckedChange={(checked) => {
                                                const enabled =
                                                    checked === true;
                                                setHasVariants(enabled);
                                                if (
                                                    enabled &&
                                                    variants.length === 0
                                                ) {
                                                    handleGenerateVariants();
                                                }
                                            }}
                                            className="mt-0.5"
                                        />
                                        <div className="space-y-0.5">
                                            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                                                <Layers className="size-4 text-primary" />
                                                This product has multiple
                                                variants
                                            </span>
                                            <p className="text-xs text-muted-foreground">
                                                Each variant gets its own
                                                inventory item and selectable
                                                option on your storefront and
                                                orders.
                                            </p>
                                        </div>
                                    </label>

                                    {hasVariants && (
                                        <div className="space-y-4">
                                            <div className="rounded border border-border bg-secondary/20 p-4">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <p className="text-xs font-semibold text-foreground">
                                                        Quick Variant Generator
                                                    </p>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={
                                                            handleGenerateVariants
                                                        }
                                                    >
                                                        <Sparkles className="me-1.5 size-3.5" />
                                                        Generate Variants
                                                    </Button>
                                                </div>
                                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label className="text-xs text-muted-foreground">
                                                            Option 1 Name &
                                                            Values
                                                        </Label>
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <Input
                                                                value={
                                                                    optionOneName
                                                                }
                                                                onChange={(e) =>
                                                                    setOptionOneName(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Size"
                                                            />
                                                            <Input
                                                                value={
                                                                    optionOneValues
                                                                }
                                                                onChange={(e) =>
                                                                    setOptionOneValues(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="S, M, L"
                                                                className="col-span-2"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label className="text-xs text-muted-foreground">
                                                            Option 2 (optional)
                                                        </Label>
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <Input
                                                                value={
                                                                    optionTwoName
                                                                }
                                                                onChange={(e) =>
                                                                    setOptionTwoName(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Color"
                                                            />
                                                            <Input
                                                                value={
                                                                    optionTwoValues
                                                                }
                                                                onChange={(e) =>
                                                                    setOptionTwoValues(
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="Black, White"
                                                                className="col-span-2"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                {variants.map(
                                                    (variant, idx) => (
                                                        <div
                                                            key={variant.key}
                                                            className="rounded border border-border bg-background p-4"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="text-xs font-semibold text-muted-foreground">
                                                                        #
                                                                        {idx +
                                                                            1}
                                                                        {idx ===
                                                                        0
                                                                            ? ' · Default'
                                                                            : ''}
                                                                    </span>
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
                                                                                className="rounded bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground"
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
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="h-7 px-2 text-destructive hover:text-destructive"
                                                                    onClick={() =>
                                                                        removeVariant(
                                                                            variant.key,
                                                                        )
                                                                    }
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </Button>
                                                            </div>

                                                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                                                                <div className="space-y-1 lg:col-span-2">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Variant
                                                                        Name
                                                                    </Label>
                                                                    <Input
                                                                        value={
                                                                            variant.name
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateVariantField(
                                                                                variant.key,
                                                                                'name',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        SKU
                                                                    </Label>
                                                                    <Input
                                                                        dir="ltr"
                                                                        value={
                                                                            variant.sku
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateVariantField(
                                                                                variant.key,
                                                                                'sku',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        placeholder="SKU"
                                                                    />
                                                                    <InputError
                                                                        message={
                                                                            formErrors[
                                                                                `variants.${idx}.sku`
                                                                            ]
                                                                        }
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Price (
                                                                        {
                                                                            currency
                                                                        }
                                                                        )
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min="0"
                                                                        step="1"
                                                                        dir="ltr"
                                                                        value={
                                                                            variant.price_dzd
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateVariantField(
                                                                                variant.key,
                                                                                'price_dzd',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        required
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Weight
                                                                        (g)
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min="0"
                                                                        dir="ltr"
                                                                        value={
                                                                            variant.weight_grams
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateVariantField(
                                                                                variant.key,
                                                                                'weight_grams',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                        placeholder="500"
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs text-muted-foreground">
                                                                        Stock
                                                                    </Label>
                                                                    <Input
                                                                        type="number"
                                                                        min="0"
                                                                        dir="ltr"
                                                                        value={
                                                                            variant.initial_stock
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) =>
                                                                            updateVariantField(
                                                                                variant.key,
                                                                                'initial_stock',
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                            )
                                                                        }
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ),
                                                )}

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={handleAddVariant}
                                                >
                                                    <Plus className="me-1.5 size-3.5" />
                                                    Add another variant
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </SettingsSection>
                    )}

                    {/* Section 5: Product Themes & Live Preview */}
                    <SettingsSection
                        title="Product themes"
                        description="Choose which storefront and product page themes this product supports. You can select multiple themes and preview each below."
                    >
                        <div className="space-y-5">
                            <ProductThemesSelector
                                options={availableThemes}
                                selected={form.data.themes}
                                onChange={(next) =>
                                    form.setData('themes', next)
                                }
                                error={formErrors.themes}
                            />

                            <ProductThemePreview
                                options={availableThemes}
                                selectedThemes={form.data.themes}
                                previewBaseUrl={quickBuyBaseUrl}
                                product={{
                                    name: form.data.name,
                                    description: form.data.description,
                                    imageUrl: displayedImageUrl,
                                    priceMinor:
                                        !isEditing &&
                                        hasVariants &&
                                        variants.length > 0
                                            ? toMinor(variants[0].price_dzd)
                                            : basePriceMinor,
                                    compareAtMinor: toNullableMinor(
                                        form.data.compare_at_dzd,
                                    ),
                                    currencyCode: currency,
                                    weightGrams: baseWeightGrams,
                                    categoryLabel:
                                        categories.find(
                                            (c) =>
                                                String(c.id) ===
                                                form.data.category_id,
                                        )?.label ?? null,
                                    variants: isEditing
                                        ? product?.variants.map((v) => ({
                                              name: v.name,
                                              priceMinor: v.price_minor,
                                          }))
                                        : hasVariants && variants.length > 0
                                          ? variants.map((v) => ({
                                                name: v.name,
                                                priceMinor: toMinor(
                                                    v.price_dzd,
                                                ),
                                            }))
                                          : undefined,
                                }}
                            />
                        </div>
                    </SettingsSection>

                    {/* Section 6: Channels & Visibility */}
                    <SettingsSection
                        title="Channels & visibility"
                        description="Choose whether this product is discoverable in the Souknet Marketplace."
                    >
                        <label className="flex cursor-pointer items-start gap-3 rounded border border-border bg-secondary/30 p-3.5">
                            <Checkbox
                                checked={form.data.is_marketplace_published}
                                onCheckedChange={(checked) =>
                                    form.setData(
                                        'is_marketplace_published',
                                        checked === true,
                                    )
                                }
                                className="mt-0.5"
                            />
                            <div className="space-y-0.5">
                                <span className="text-sm font-medium text-foreground">
                                    Publish to Souknet Marketplace
                                </span>
                                <p className="text-xs text-muted-foreground">
                                    Customers browsing the public marketplace
                                    will be able to discover and order this
                                    product.
                                </p>
                            </div>
                        </label>
                    </SettingsSection>
                </SettingsCard>
            </div>
        </>
    );
}
