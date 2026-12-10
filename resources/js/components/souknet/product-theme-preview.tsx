import {
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    Monitor,
    Package,
    ShieldCheck,
    ShoppingBag,
    Smartphone,
    Sparkles,
    Truck,
} from 'lucide-react';
import { useState } from 'react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import type { ProductThemeOption } from '@/components/souknet/product-themes-selector';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ProductThemePreviewProps = {
    options: ProductThemeOption[];
    selectedThemes: string[];
    previewBaseUrl?: string | null;
    product: {
        name: string;
        description: string;
        imageUrl: string | null;
        priceMinor: number;
        compareAtMinor: number | null;
        currencyCode: string;
        weightGrams: number | null;
        categoryLabel?: string | null;
        variants?: Array<{ name: string; priceMinor: number }>;
    };
};

type ThemeVisualConfig = {
    container: string;
    card: string;
    badge: string;
    badgeText: string;
    title: string;
    subtitle: string;
    price: string;
    cta: string;
    accent: string;
    imageBg: string;
    highlights: string[];
};

const THEME_CONFIGS: Record<string, ThemeVisualConfig> = {
    editorial: {
        container: 'bg-[#F7F7F2] text-[#20251F]',
        card: 'bg-white border-[#E2E2DA]',
        badge: 'bg-[#E2EBDF] text-[#365C48] border-[#C9DBC3]',
        badgeText: 'Editorial Pick · Cash on Delivery',
        title: 'font-semibold tracking-tight text-[#20251F]',
        subtitle: 'text-[#646C62]',
        price: 'text-[#365C48]',
        cta: 'bg-[#365C48] text-white hover:bg-[#2C4C3B]',
        accent: '#365C48',
        imageBg: 'bg-[#EFEFE8]',
        highlights: ['58 Wilayas Delivery', 'Pay on Arrival', 'Verified Store'],
    },
    bold: {
        container: 'bg-white text-zinc-950',
        card: 'bg-zinc-50 border-zinc-200',
        badge: 'bg-orange-600 text-white border-orange-600',
        badgeText: 'HOT OFFER · LIMITED STOCK',
        title: 'font-extrabold tracking-tight uppercase text-zinc-950',
        subtitle: 'text-zinc-600',
        price: 'text-orange-600',
        cta: 'bg-orange-600 text-white hover:bg-orange-700 font-bold uppercase tracking-wide',
        accent: '#C2410C',
        imageBg: 'bg-orange-50/60',
        highlights: [
            'Express 24-48h Dispatch',
            'COD Accepted',
            'Easy Exchange',
        ],
    },
    warm: {
        container: 'bg-[#FAF6F0] text-[#2E2218]',
        card: 'bg-[#FFFDF9] border-[#E8DEC8]',
        badge: 'bg-amber-100 text-amber-900 border-amber-200',
        badgeText: 'Crafted Collection',
        title: 'font-semibold tracking-tight text-[#2E2218]',
        subtitle: 'text-[#7A6855]',
        price: 'text-amber-800',
        cta: 'bg-amber-700 text-white hover:bg-amber-800',
        accent: '#B45309',
        imageBg: 'bg-[#F3ECE0]',
        highlights: [
            'Artisan Quality',
            '58 Wilayas COD',
            'Inspect Before Paying',
        ],
    },
    minimal: {
        container: 'bg-white text-zinc-900',
        card: 'bg-white border-zinc-200',
        badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
        badgeText: 'Essential',
        title: 'font-medium tracking-tight text-zinc-900',
        subtitle: 'text-zinc-500',
        price: 'text-zinc-900',
        cta: 'bg-zinc-900 text-white hover:bg-zinc-800',
        accent: '#18181B',
        imageBg: 'bg-zinc-100',
        highlights: ['Direct COD', 'Fast Delivery', 'Simple Returns'],
    },
    luxury: {
        container: 'bg-[#141210] text-[#F5EFE6]',
        card: 'bg-[#1D1A16] border-[#332C22]',
        badge: 'bg-[#2B2318] text-amber-300 border-[#4A3B27]',
        badgeText: 'Signature Edition',
        title: 'font-semibold tracking-wide text-[#F5EFE6]',
        subtitle: 'text-[#A89B88]',
        price: 'text-amber-400',
        cta: 'bg-amber-500 text-zinc-950 hover:bg-amber-400 font-semibold',
        accent: '#D97706',
        imageBg: 'bg-[#241F1A]',
        highlights: [
            'Premium Packaging',
            'VIP COD Courier',
            'Guaranteed Authenticity',
        ],
    },
    tech: {
        container: 'bg-slate-50 text-slate-900',
        card: 'bg-white border-slate-200',
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        badgeText: 'Verified Specs · Warranty',
        title: 'font-semibold tracking-tight text-slate-900',
        subtitle: 'text-slate-600',
        price: 'text-blue-700',
        cta: 'bg-blue-700 text-white hover:bg-blue-800',
        accent: '#1D4ED8',
        imageBg: 'bg-slate-100',
        highlights: [
            '12-Month Warranty',
            'Tracked Courier',
            'Pay Cash on Delivery',
        ],
    },
};

export function ProductThemePreview({
    options,
    selectedThemes,
    previewBaseUrl,
    product,
}: ProductThemePreviewProps) {
    const [activeThemeCode, setActiveThemeCode] = useState<string>(
        selectedThemes[0] ?? 'editorial',
    );
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
    const [copied, setCopied] = useState(false);

    const effectiveThemeCode = selectedThemes.includes(activeThemeCode)
        ? activeThemeCode
        : (selectedThemes[0] ?? 'editorial');

    const liveThemeUrl = previewBaseUrl
        ? `${previewBaseUrl}?theme=${encodeURIComponent(effectiveThemeCode)}`
        : null;

    const handleCopyLink = () => {
        if (!liveThemeUrl) {
            return;
        }
        const fullUrl = liveThemeUrl.startsWith('http')
            ? liveThemeUrl
            : `${window.location.origin}${liveThemeUrl}`;
        void navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
    };

    const themeMeta =
        options.find((o) => o.code === effectiveThemeCode) ?? options[0];
    const visual = THEME_CONFIGS[effectiveThemeCode] ?? THEME_CONFIGS.editorial;

    const selectedOptions = options.filter((o) =>
        selectedThemes.includes(o.code),
    );

    const hasDiscount =
        product.compareAtMinor !== null &&
        product.compareAtMinor > product.priceMinor;

    return (
        <div className="space-y-3 rounded border border-border bg-secondary/20 p-4">
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="me-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <Sparkles className="size-3.5 text-primary" />
                        Preview:
                    </span>
                    {selectedOptions.map((opt) => {
                        const isActive = opt.code === effectiveThemeCode;

                        return (
                            <button
                                key={opt.code}
                                type="button"
                                onClick={() => setActiveThemeCode(opt.code)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors',
                                    isActive
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                                )}
                            >
                                <span
                                    className="size-2.5 rounded-full border border-white/40"
                                    style={{ backgroundColor: opt.swatch }}
                                />
                                {opt.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {liveThemeUrl && (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                                onClick={handleCopyLink}
                            >
                                {copied ? (
                                    <Check className="me-1 size-3.5 text-primary" />
                                ) : (
                                    <Copy className="me-1 size-3.5" />
                                )}
                                {copied ? 'Copied' : 'Copy Buy URL'}
                            </Button>
                            <Button
                                asChild
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                            >
                                <a
                                    href={liveThemeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ShoppingBag className="me-1 size-3.5" />
                                    Preview Quick Cart
                                    <ExternalLink className="ms-1 size-3" />
                                </a>
                            </Button>
                        </>
                    )}

                    <div className="inline-flex rounded border border-border bg-background p-0.5 text-xs">
                        <button
                            type="button"
                            onClick={() => setViewport('desktop')}
                            className={cn(
                                'inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors',
                                viewport === 'desktop'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Monitor className="size-3.5" />
                            Desktop
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewport('mobile')}
                            className={cn(
                                'inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors',
                                viewport === 'mobile'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Smartphone className="size-3.5" />
                            Mobile
                        </button>
                    </div>
                </div>
            </div>

            {/* Live Simulated Storefront Product Canvas */}
            <div className="flex justify-center overflow-x-auto rounded border border-border bg-muted/30 p-3">
                <div
                    className={cn(
                        'w-full overflow-hidden rounded border border-border shadow-xs transition-all',
                        visual.container,
                        viewport === 'mobile' ? 'max-w-[375px]' : 'max-w-full',
                    )}
                >
                    <div
                        className={cn(
                            'grid gap-5 p-5',
                            viewport === 'desktop' ? 'md:grid-cols-12' : '',
                        )}
                    >
                        {/* Media */}
                        <div
                            className={cn(
                                'overflow-hidden rounded border',
                                visual.card,
                                visual.imageBg,
                                viewport === 'desktop' ? 'md:col-span-5' : '',
                            )}
                        >
                            <div className="relative aspect-[4/3] w-full">
                                {product.imageUrl ? (
                                    <img
                                        src={product.imageUrl}
                                        alt={product.name || 'Product preview'}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <div className="flex size-full flex-col items-center justify-center gap-1.5 opacity-60">
                                        <Package className="size-8" />
                                        <span className="text-[11px]">
                                            Product Image Preview
                                        </span>
                                    </div>
                                )}
                                {hasDiscount && product.compareAtMinor && (
                                    <span className="absolute start-2.5 top-2.5 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                        -
                                        {Math.round(
                                            ((product.compareAtMinor -
                                                product.priceMinor) /
                                                product.compareAtMinor) *
                                                100,
                                        )}
                                        %
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Details & Mock COD Box */}
                        <div
                            className={cn(
                                'flex flex-col justify-between space-y-4',
                                viewport === 'desktop' ? 'md:col-span-7' : '',
                            )}
                        >
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={cn(
                                            'inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-medium',
                                            visual.badge,
                                        )}
                                    >
                                        {visual.badgeText}
                                    </span>
                                    {product.categoryLabel && (
                                        <span
                                            className={cn(
                                                'text-[11px]',
                                                visual.subtitle,
                                            )}
                                        >
                                            {product.categoryLabel}
                                        </span>
                                    )}
                                </div>

                                <h3 className={cn('text-lg', visual.title)}>
                                    {product.name.trim() || 'Untitled Product'}
                                </h3>

                                <div className="flex flex-wrap items-baseline gap-2.5">
                                    <MoneyDisplay
                                        amountMinor={product.priceMinor}
                                        currency={product.currencyCode}
                                        className={cn(
                                            'text-xl font-bold',
                                            visual.price,
                                        )}
                                    />
                                    {hasDiscount &&
                                        product.compareAtMinor !== null && (
                                            <span
                                                className={cn(
                                                    'text-xs line-through opacity-70',
                                                    visual.subtitle,
                                                )}
                                            >
                                                <MoneyDisplay
                                                    amountMinor={
                                                        product.compareAtMinor
                                                    }
                                                    currency={
                                                        product.currencyCode
                                                    }
                                                />
                                            </span>
                                        )}
                                    {product.weightGrams !== null &&
                                        product.weightGrams > 0 && (
                                            <span
                                                dir="ltr"
                                                className={cn(
                                                    'text-[11px]',
                                                    visual.subtitle,
                                                )}
                                            >
                                                · {product.weightGrams}g
                                            </span>
                                        )}
                                </div>

                                <p
                                    className={cn(
                                        'line-clamp-3 text-xs leading-relaxed',
                                        visual.subtitle,
                                    )}
                                >
                                    {product.description.trim() ||
                                        'Your product description will appear here with Cash on Delivery details.'}
                                </p>

                                {product.variants &&
                                    product.variants.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            {product.variants
                                                .slice(0, 5)
                                                .map((variant, idx) => (
                                                    <span
                                                        key={`${variant.name}-${idx}`}
                                                        className={cn(
                                                            'rounded border px-2 py-0.5 text-[11px]',
                                                            idx === 0
                                                                ? visual.badge
                                                                : visual.card,
                                                        )}
                                                    >
                                                        {variant.name}
                                                    </span>
                                                ))}
                                        </div>
                                    )}
                            </div>

                            <div className="space-y-3 pt-1">
                                <div className="flex flex-wrap gap-3 text-[11px]">
                                    <span className="inline-flex items-center gap-1 opacity-85">
                                        <Truck className="size-3.5" />
                                        {visual.highlights[0]}
                                    </span>
                                    <span className="inline-flex items-center gap-1 opacity-85">
                                        <CheckCircle2 className="size-3.5" />
                                        {visual.highlights[1]}
                                    </span>
                                    <span className="inline-flex items-center gap-1 opacity-85">
                                        <ShieldCheck className="size-3.5" />
                                        {visual.highlights[2]}
                                    </span>
                                </div>

                                <div
                                    className={cn(
                                        'flex w-full items-center justify-center rounded px-4 py-2.5 text-xs font-medium transition-colors',
                                        visual.cta,
                                    )}
                                >
                                    Order Cash on Delivery ·{' '}
                                    {themeMeta?.label ?? 'Editorial'} Theme
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
