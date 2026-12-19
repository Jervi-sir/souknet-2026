import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    ExternalLink,
    Globe,
    Megaphone,
    Package,
    Rocket,
    ShoppingBag,
    Sparkles,
    Store,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import InputError from '@/components/input-error';
import { MoneyDisplay } from '@/components/souknet/money-display';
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
import { gettingStarted } from '@/routes/dashboard';
import { upsert as upsertBusinessProfile } from '@/routes/dashboard/business-profile';
import { store as storeLandingPage } from '@/routes/dashboard/landing-pages';
import {
    create as ordersCreate,
    index as ordersIndex,
} from '@/routes/dashboard/orders';
import {
    index as productsIndex,
    store as storeProduct,
    toggleMarketplace,
} from '@/routes/dashboard/products';
import {
    index as storesIndex,
    store as storeStorefront,
} from '@/routes/dashboard/stores';
import { store as storeOrganization } from '@/routes/organizations';
import { home as storefrontHome } from '@/routes/storefront';

type GettingStartedProps = {
    progress: {
        has_organization: boolean;
        has_store: boolean;
        has_product: boolean;
        has_channel_presence: boolean;
        has_order: boolean;
        stores_count: number;
        products_count: number;
        orders_count: number;
        first_store: {
            name: string;
            subdomain: string;
            is_published: boolean;
        } | null;
        first_product: {
            ulid: string;
            name: string;
            is_marketplace_published: boolean;
        } | null;
    };
    channelData?: {
        products: Array<{
            id: number;
            ulid: string;
            name: string;
            is_marketplace_published: boolean;
        }>;
        wilayas: Array<{ id: number; label: string }>;
        business_profile: {
            name: string;
            slug: string;
            tagline: string;
            wilaya_id: number | null;
            phone: string;
            is_published: boolean;
        } | null;
    };
};

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function getDefaultActiveStep(
    progress: GettingStartedProps['progress'],
): number {
    if (!progress.has_organization) {
        return 1;
    }
    if (!progress.has_store) {
        return 2;
    }
    if (!progress.has_product) {
        return 3;
    }
    if (!progress.has_channel_presence) {
        return 4;
    }

    return 5;
}

export default function GettingStarted({
    progress,
    channelData,
}: GettingStartedProps) {
    const { tenancy } = usePage().props;
    const organization = tenancy.currentOrganization;

    const [activeStep, setActiveStep] = useState<number>(() =>
        getDefaultActiveStep(progress),
    );
    const [activeChannel, setActiveChannel] = useState<
        'directory' | 'marketplace' | 'landing_page'
    >('directory');
    const [channelDecisions, setChannelDecisions] = useState<{
        directory: 'pending' | 'done' | 'later';
        marketplace: 'pending' | 'done' | 'later';
        landing_page: 'pending' | 'done' | 'later';
    }>({
        directory: channelData?.business_profile?.is_published
            ? 'done'
            : 'pending',
        marketplace: (channelData?.products ?? []).some(
            (p) => p.is_marketplace_published,
        )
            ? 'done'
            : 'pending',
        landing_page: 'pending',
    });

    // Automatically advance only for Steps 1-3 (never jump out of Step 4 while configuring channels).
    useEffect(() => {
        setActiveStep((current) => {
            if (current === 4) {
                return 4;
            }

            return getDefaultActiveStep(progress);
        });
    }, [progress]);

    const orgForm = useForm({
        name: '',
        slug: '',
        default_currency_code: 'DZD',
        default_locale: 'ar',
        redirect_to: 'getting_started',
    });

    const storeForm = useForm({
        name: '',
        subdomain: '',
    });

    const productForm = useForm({
        name: '',
        sku: '',
        price_dzd: '2500',
        initial_stock: '10',
    });

    const businessProfileForm = useForm({
        name: channelData?.business_profile?.name ?? organization?.name ?? '',
        slug: channelData?.business_profile?.slug ?? organization?.slug ?? '',
        tagline: channelData?.business_profile?.tagline ?? '',
        wilaya_id: channelData?.business_profile?.wilaya_id
            ? String(channelData.business_profile.wilaya_id)
            : '',
        phone: channelData?.business_profile?.phone ?? '',
        is_published: true,
    });

    const landingPageForm = useForm({
        product_id: channelData?.products[0]
            ? String(channelData.products[0].id)
            : '',
        title: '',
        slug: '',
        headline: '',
        promo_price_dzd: '',
        is_published: true,
    });

    const steps = [
        {
            number: 1,
            title: 'Create Organization',
            subtitle: 'Isolate your workspace & currency',
            icon: Building2,
            done: progress.has_organization,
            locked: false,
        },
        {
            number: 2,
            title: 'Launch Storefront',
            subtitle: 'Claim your public /s/ store URL',
            icon: Store,
            done: progress.has_store,
            locked: !progress.has_organization,
        },
        {
            number: 3,
            title: 'Add First Product',
            subtitle: 'Set DZD pricing & initial stock',
            icon: Package,
            done: progress.has_product,
            locked: !progress.has_organization,
        },
        {
            number: 4,
            title: 'Publish Channels',
            subtitle: 'Directory, Marketplace & Landing Pages',
            icon: Megaphone,
            done: progress.has_channel_presence,
            locked: !progress.has_organization,
        },
        {
            number: 5,
            title: 'First COD Order',
            subtitle: 'Verify end-to-end order flow',
            icon: ShoppingBag,
            done: progress.has_order,
            locked: !progress.has_organization,
        },
    ];

    const completedCount = steps.filter((s) => s.done).length;
    const progressPercent = Math.round((completedCount / steps.length) * 100);

    const previewOrgSlug =
        orgForm.data.slug || slugify(orgForm.data.name) || 'your-business';
    const previewSubdomain =
        storeForm.data.subdomain || slugify(storeForm.data.name) || 'my-store';
    const previewPriceMinor = Math.max(
        0,
        Math.round(Number.parseFloat(productForm.data.price_dzd || '0') * 100),
    );
    const previewStock = Math.max(
        0,
        Number.parseInt(productForm.data.initial_stock || '0', 10),
    );

    const handleCreateOrg = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        orgForm.post(storeOrganization().url, {
            preserveScroll: true,
        });
    };

    const handleCreateStore = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        storeForm.transform((data) => ({
            ...data,
            redirect_to: 'getting-started',
        }));
        storeForm.post(storeStorefront().url, {
            preserveScroll: true,
            onSuccess: () => storeForm.reset(),
        });
    };

    const handleCreateProduct = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        productForm.transform(() => ({
            name: productForm.data.name,
            sku: productForm.data.sku || null,
            price_minor: previewPriceMinor,
            initial_stock: previewStock,
        }));

        productForm.post(storeProduct().url, {
            preserveScroll: true,
            onSuccess: () => productForm.reset(),
        });
    };

    const handleSaveBusinessProfile = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        businessProfileForm.transform((data) => ({
            ...data,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
            tagline: data.tagline || null,
            phone: data.phone || null,
            is_published: true,
        }));
        businessProfileForm.put(upsertBusinessProfile().url, {
            preserveScroll: true,
            onSuccess: () => {
                setChannelDecisions((prev) => ({ ...prev, directory: 'done' }));
                setActiveChannel('marketplace');
            },
        });
    };

    const handleCreateLandingPage = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const promoDzd = Number.parseFloat(
            landingPageForm.data.promo_price_dzd || '',
        );
        const promoMinor =
            !Number.isNaN(promoDzd) && promoDzd > 0
                ? Math.round(promoDzd * 100)
                : null;

        landingPageForm.transform((data) => ({
            product_id: Number(data.product_id),
            title: data.title,
            slug: data.slug || slugify(data.title),
            headline: data.headline,
            promo_price_minor: promoMinor,
            is_published: true,
        }));
        landingPageForm.post(storeLandingPage().url, {
            preserveScroll: true,
            onSuccess: () => {
                landingPageForm.reset();
                setChannelDecisions((prev) => ({
                    ...prev,
                    landing_page: 'done',
                }));
            },
        });
    };

    if (!progress.has_organization) {
        return (
            <>
                <Head title="Create Your Organization — Setup Guide" />
                <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
                    <div className="mx-auto my-auto w-full max-w-xl animate-in rounded border border-border bg-card p-6 shadow-xs duration-300 fade-in-0 zoom-in-95 slide-in-from-bottom-3 motion-reduce:animate-none sm:p-8">
                        <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded border border-primary/30 bg-primary/10 text-primary">
                                    <Building2 className="size-5" />
                                </div>
                                <div>
                                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                        <Sparkles className="size-3.5" />
                                        <span>Step 1 of 5 · Setup Journey</span>
                                    </div>
                                    <h1 className="text-xl font-semibold tracking-tight text-foreground">
                                        Create Your Organization
                                    </h1>
                                </div>
                            </div>
                            <StatusBadge label="0 / 5" tone="info" />
                        </div>

                        <p className="mt-4 text-sm text-muted-foreground">
                            Your organization is your private multi-tenant
                            workspace for stores, products, COD orders, and
                            finances. You&apos;ll launch your first store next.
                        </p>

                        <form
                            onSubmit={handleCreateOrg}
                            className="mt-6 space-y-5"
                        >
                            <div className="space-y-1.5">
                                <Label htmlFor="org_name">Business Name</Label>
                                <Input
                                    id="org_name"
                                    value={orgForm.data.name}
                                    onChange={(e) =>
                                        orgForm.setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Atlas Leather Algiers"
                                    required
                                    autoFocus
                                />
                                <InputError message={orgForm.errors.name} />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="org_slug">
                                        Workspace Slug (optional)
                                    </Label>
                                    <Input
                                        id="org_slug"
                                        dir="ltr"
                                        value={orgForm.data.slug}
                                        onChange={(e) =>
                                            orgForm.setData(
                                                'slug',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={previewOrgSlug}
                                    />
                                    <InputError message={orgForm.errors.slug} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="org_locale">
                                        Default Language
                                    </Label>
                                    <Select
                                        value={orgForm.data.default_locale}
                                        onValueChange={(v) =>
                                            orgForm.setData('default_locale', v)
                                        }
                                    >
                                        <SelectTrigger id="org_locale">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ar">
                                                العربية (Arabic RTL)
                                            </SelectItem>
                                            <SelectItem value="fr">
                                                Français (French)
                                            </SelectItem>
                                            <SelectItem value="en">
                                                English
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="flex items-center justify-between rounded border border-border bg-secondary/40 px-3.5 py-2.5 text-xs">
                                <span className="text-muted-foreground">
                                    Workspace Preview
                                </span>
                                <span
                                    dir="ltr"
                                    className="truncate font-mono font-medium text-foreground"
                                >
                                    souknet / {previewOrgSlug} · DZD
                                </span>
                            </div>

                            <Button
                                type="submit"
                                size="lg"
                                className="w-full"
                                disabled={orgForm.processing}
                            >
                                {orgForm.processing
                                    ? 'Creating Organization...'
                                    : 'Create Organization & Continue'}
                                <ArrowRight className="ms-1.5 size-4" />
                            </Button>
                        </form>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Setup Guide" />
            <div className="flex w-full flex-1 flex-col gap-3">
                {/* Editorial Hero & Segmented Progress Bar */}
                <div className="animate-in rounded border border-border bg-card p-6 duration-300 fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                                <Sparkles className="size-3.5" />
                                <span>Souknet Merchant Launchpad</span>
                            </div>
                            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                                {completedCount === 5
                                    ? 'Your Souknet workspace is ready!'
                                    : 'Set up your Algerian COD business'}
                            </h1>
                            <p className="max-w-2xl text-sm text-muted-foreground">
                                {completedCount === 5
                                    ? 'You have completed every onboarding milestone. Manage your operations from the dashboard anytime.'
                                    : 'Complete these 5 quick steps to go from zero to live COD orders across storefronts, marketplace, and campaigns.'}
                            </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                            <div className="text-end">
                                <div className="text-lg font-semibold text-foreground tabular-nums">
                                    {progressPercent}%
                                </div>
                                <div className="text-xs text-muted-foreground tabular-nums">
                                    {completedCount} of {steps.length} done
                                </div>
                            </div>
                            {completedCount === 5 && (
                                <Button size="sm" asChild>
                                    <Link href={dashboard().url}>
                                        Go to Dashboard
                                        <ArrowRight className="ms-1.5 size-4" />
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Segmented Animated Progress Bar */}
                    <div className="mt-5 grid grid-cols-5 gap-2">
                        {steps.map((step) => (
                            <button
                                key={step.number}
                                type="button"
                                disabled={step.locked}
                                onClick={() => setActiveStep(step.number)}
                                aria-label={`Jump to step ${step.number}: ${step.title}`}
                                className="group flex flex-col gap-1.5 text-start disabled:cursor-not-allowed"
                            >
                                <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-secondary">
                                    <div
                                        className={`h-full transition-all duration-500 ease-out ${
                                            step.done
                                                ? 'w-full bg-success'
                                                : activeStep === step.number
                                                  ? 'w-1/2 bg-primary'
                                                  : 'w-0 bg-primary'
                                        }`}
                                    />
                                </div>
                                <span
                                    className={`hidden text-[11px] transition-colors sm:block ${
                                        activeStep === step.number
                                            ? 'font-semibold text-foreground'
                                            : step.done
                                              ? 'text-muted-foreground'
                                              : 'text-muted-foreground/70'
                                    }`}
                                >
                                    {step.number}. {step.title}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* 2-Column Stepper + Interactive Stage */}
                <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
                    {/* Left Column: Interactive Stepper Rail */}
                    <nav
                        aria-label="Onboarding steps"
                        className="space-y-2 lg:col-span-3"
                    >
                        {steps.map((step) => {
                            const Icon = step.icon;
                            const isActive = activeStep === step.number;

                            return (
                                <button
                                    key={step.number}
                                    type="button"
                                    disabled={step.locked}
                                    onClick={() => setActiveStep(step.number)}
                                    className={`flex w-full items-center gap-3.5 rounded border p-3.5 text-start transition-all duration-200 ${
                                        isActive
                                            ? 'border-primary bg-card shadow-xs'
                                            : step.done
                                              ? 'border-border bg-card/70 hover:border-primary/40 hover:bg-card'
                                              : step.locked
                                                ? 'cursor-not-allowed border-border/60 bg-secondary/20 opacity-55'
                                                : 'border-border bg-card/70 hover:border-primary/40 hover:bg-card'
                                    }`}
                                >
                                    <div
                                        className={`flex size-9 shrink-0 items-center justify-center rounded border transition-all duration-200 ${
                                            step.done
                                                ? 'border-success/30 bg-success/10 text-success'
                                                : isActive
                                                  ? 'border-primary bg-primary text-primary-foreground'
                                                  : 'border-border bg-secondary text-muted-foreground'
                                        }`}
                                    >
                                        {step.done ? (
                                            <Check className="size-4 animate-in duration-200 zoom-in-75" />
                                        ) : (
                                            <Icon className="size-4" />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`truncate text-sm font-medium ${
                                                    isActive
                                                        ? 'text-foreground'
                                                        : 'text-foreground/85'
                                                }`}
                                            >
                                                {step.number}. {step.title}
                                            </span>
                                            {step.done && (
                                                <span className="text-[11px] font-medium text-success">
                                                    Done
                                                </span>
                                            )}
                                        </div>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {step.subtitle}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </nav>

                    {/* Right Column: Animated Active Step Stage */}
                    <div className="lg:col-span-9">
                        <div
                            key={activeStep}
                            className="animate-in rounded border border-border bg-card p-6 duration-300 fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
                        >
                            {/* STEP 1 */}
                            {activeStep === 1 && (
                                <div className="space-y-6">
                                    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                                        <div>
                                            <span className="text-xs font-medium text-primary">
                                                Step 1 of 5
                                            </span>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                Create Your Organization
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Your organization is your
                                                private multi-tenant workspace
                                                for stores, products, orders,
                                                and finances.
                                            </p>
                                        </div>
                                        {progress.has_organization && (
                                            <StatusBadge
                                                label="Completed"
                                                tone="success"
                                            />
                                        )}
                                    </div>

                                    {organization && (
                                        <div className="flex items-center justify-between rounded border border-border bg-secondary/40 p-4">
                                            <div className="flex items-center gap-3">
                                                <CheckCircle2 className="size-5 text-success" />
                                                <div>
                                                    <div className="text-sm font-semibold text-foreground">
                                                        {organization.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        Slug:{' '}
                                                        <span dir="ltr">
                                                            {organization.slug}
                                                        </span>{' '}
                                                        · Currency:{' '}
                                                        {
                                                            organization.default_currency_code
                                                        }
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                onClick={() => setActiveStep(2)}
                                            >
                                                Next Step
                                                <ArrowRight className="ms-1.5 size-4" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STEP 2 */}
                            {activeStep === 2 && (
                                <div className="space-y-6">
                                    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                                        <div>
                                            <span className="text-xs font-medium text-primary">
                                                Step 2 of 5
                                            </span>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                Launch Your First Storefront
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Every store gets a fast,
                                                mobile-ready Cash on Delivery
                                                catalog page with built-in order
                                                tracking.
                                            </p>
                                        </div>
                                        {progress.has_store && (
                                            <StatusBadge
                                                label="Live"
                                                tone="success"
                                            />
                                        )}
                                    </div>

                                    {progress.has_store &&
                                    progress.first_store ? (
                                        <div className="flex flex-col justify-between gap-4 rounded border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center">
                                            <div className="flex items-center gap-3">
                                                <CheckCircle2 className="size-5 text-success" />
                                                <div>
                                                    <div className="text-sm font-semibold text-foreground">
                                                        {
                                                            progress.first_store
                                                                .name
                                                        }
                                                    </div>
                                                    <div
                                                        dir="ltr"
                                                        className="font-mono text-xs text-muted-foreground"
                                                    >
                                                        /s/
                                                        {
                                                            progress.first_store
                                                                .subdomain
                                                        }
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <Link
                                                        href={
                                                            storefrontHome(
                                                                progress
                                                                    .first_store
                                                                    .subdomain,
                                                            ).url
                                                        }
                                                    >
                                                        <ExternalLink className="me-1.5 size-3.5" />
                                                        Open Store
                                                    </Link>
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <Link
                                                        href={storesIndex().url}
                                                    >
                                                        All Stores (
                                                        {progress.stores_count})
                                                    </Link>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        setActiveStep(3)
                                                    }
                                                >
                                                    Next Step
                                                    <ArrowRight className="ms-1.5 size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <form
                                            onSubmit={handleCreateStore}
                                            className="space-y-5"
                                        >
                                            <div className="rounded border border-border bg-secondary/40 p-3.5">
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <Globe className="size-3.5 text-primary" />
                                                    <span>
                                                        Live Storefront URL
                                                        Preview
                                                    </span>
                                                </div>
                                                <div
                                                    dir="ltr"
                                                    className="mt-1.5 truncate font-mono text-sm font-medium text-foreground"
                                                >
                                                    https://souknet.dz/s/
                                                    <span className="text-primary">
                                                        {previewSubdomain}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="store_name">
                                                        Store Name
                                                    </Label>
                                                    <Input
                                                        id="store_name"
                                                        value={
                                                            storeForm.data.name
                                                        }
                                                        onChange={(e) => {
                                                            const nextName =
                                                                e.target.value;
                                                            storeForm.setData(
                                                                'name',
                                                                nextName,
                                                            );
                                                            if (
                                                                !storeForm.data
                                                                    .subdomain
                                                            ) {
                                                                storeForm.setData(
                                                                    'subdomain',
                                                                    slugify(
                                                                        nextName,
                                                                    ),
                                                                );
                                                            }
                                                        }}
                                                        placeholder="e.g. Atlas Leather"
                                                        required
                                                        autoFocus
                                                    />
                                                    <InputError
                                                        message={
                                                            storeForm.errors
                                                                .name
                                                        }
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label htmlFor="store_subdomain">
                                                        Store Subdomain
                                                    </Label>
                                                    <Input
                                                        id="store_subdomain"
                                                        dir="ltr"
                                                        value={
                                                            storeForm.data
                                                                .subdomain
                                                        }
                                                        onChange={(e) =>
                                                            storeForm.setData(
                                                                'subdomain',
                                                                slugify(
                                                                    e.target
                                                                        .value,
                                                                ),
                                                            )
                                                        }
                                                        placeholder="atlas-leather"
                                                        required
                                                    />
                                                    <InputError
                                                        message={
                                                            storeForm.errors
                                                                .subdomain
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-border pt-4">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setActiveStep(1)
                                                    }
                                                >
                                                    <ArrowLeft className="me-1.5 size-4" />
                                                    Back
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    size="lg"
                                                    disabled={
                                                        storeForm.processing
                                                    }
                                                >
                                                    {storeForm.processing
                                                        ? 'Creating Store...'
                                                        : 'Launch Storefront'}
                                                    <ArrowRight className="ms-1.5 size-4" />
                                                </Button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            )}

                            {/* STEP 3 */}
                            {activeStep === 3 && (
                                <div className="space-y-6">
                                    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                                        <div>
                                            <span className="text-xs font-medium text-primary">
                                                Step 3 of 5
                                            </span>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                Add Your First Product & Stock
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Your product is shared across
                                                stores, landing pages, and
                                                optional Marketplace listings
                                                with real-time stock
                                                reservation.
                                            </p>
                                        </div>
                                        {progress.has_product && (
                                            <StatusBadge
                                                label={`${progress.products_count} Product${progress.products_count === 1 ? '' : 's'}`}
                                                tone="success"
                                            />
                                        )}
                                    </div>

                                    {progress.has_product ? (
                                        <div className="flex flex-col justify-between gap-4 rounded border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center">
                                            <div className="flex items-center gap-3">
                                                <CheckCircle2 className="size-5 text-success" />
                                                <div>
                                                    <div className="text-sm font-semibold text-foreground">
                                                        {progress.first_product
                                                            ?.name ??
                                                            'Catalog Ready'}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {
                                                            progress.products_count
                                                        }{' '}
                                                        product
                                                        {progress.products_count ===
                                                        1
                                                            ? ''
                                                            : 's'}{' '}
                                                        with tracked inventory
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <Link
                                                        href={
                                                            productsIndex().url
                                                        }
                                                    >
                                                        Manage Products
                                                    </Link>
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        setActiveStep(4)
                                                    }
                                                >
                                                    Next Step
                                                    <ArrowRight className="ms-1.5 size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <form
                                            onSubmit={handleCreateProduct}
                                            className="space-y-5"
                                        >
                                            <div className="grid gap-6 md:grid-cols-12">
                                                <div className="space-y-4 md:col-span-7">
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="prod_name">
                                                            Product Name
                                                        </Label>
                                                        <Input
                                                            id="prod_name"
                                                            value={
                                                                productForm.data
                                                                    .name
                                                            }
                                                            onChange={(e) =>
                                                                productForm.setData(
                                                                    'name',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="e.g. Artisanal Leather Wallet"
                                                            required
                                                            autoFocus
                                                        />
                                                        <InputError
                                                            message={
                                                                productForm
                                                                    .errors.name
                                                            }
                                                        />
                                                    </div>

                                                    <div className="grid gap-4 sm:grid-cols-2">
                                                        <div className="space-y-1.5">
                                                            <Label htmlFor="prod_price">
                                                                Price (DZD)
                                                            </Label>
                                                            <Input
                                                                id="prod_price"
                                                                type="number"
                                                                min="0"
                                                                dir="ltr"
                                                                value={
                                                                    productForm
                                                                        .data
                                                                        .price_dzd
                                                                }
                                                                onChange={(e) =>
                                                                    productForm.setData(
                                                                        'price_dzd',
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                required
                                                            />
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <Label htmlFor="prod_stock">
                                                                Initial Stock
                                                            </Label>
                                                            <Input
                                                                id="prod_stock"
                                                                type="number"
                                                                min="0"
                                                                dir="ltr"
                                                                value={
                                                                    productForm
                                                                        .data
                                                                        .initial_stock
                                                                }
                                                                onChange={(e) =>
                                                                    productForm.setData(
                                                                        'initial_stock',
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                required
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="rounded border border-border bg-secondary/35 p-4 md:col-span-5">
                                                    <div className="text-[11px] font-medium text-muted-foreground">
                                                        Live Card Preview
                                                    </div>
                                                    <div className="mt-2.5 overflow-hidden rounded border border-border bg-card">
                                                        <div className="flex aspect-[16/9] items-center justify-center border-b border-border bg-secondary/60">
                                                            <Package className="size-8 text-primary/70" />
                                                        </div>
                                                        <div className="p-3">
                                                            <div className="truncate text-sm font-semibold text-foreground">
                                                                {productForm
                                                                    .data
                                                                    .name ||
                                                                    'Your First Product'}
                                                            </div>
                                                            <div className="mt-1 flex items-center justify-between text-xs">
                                                                <MoneyDisplay
                                                                    amountMinor={
                                                                        previewPriceMinor
                                                                    }
                                                                    currency="DZD"
                                                                    className="font-semibold text-primary"
                                                                />
                                                                <span className="text-muted-foreground tabular-nums">
                                                                    {
                                                                        previewStock
                                                                    }{' '}
                                                                    in stock
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-border pt-4">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        setActiveStep(2)
                                                    }
                                                >
                                                    <ArrowLeft className="me-1.5 size-4" />
                                                    Back
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    size="lg"
                                                    disabled={
                                                        productForm.processing
                                                    }
                                                >
                                                    {productForm.processing
                                                        ? 'Saving Product...'
                                                        : 'Save First Product'}
                                                    <ArrowRight className="ms-1.5 size-4" />
                                                </Button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            )}

                            {/* STEP 4 */}
                            {activeStep === 4 && (
                                <div className="space-y-6">
                                    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                                        <div>
                                            <span className="text-xs font-medium text-primary">
                                                Step 4 of 5
                                            </span>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                Publish Your Sales Channels
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Choose how Algerian buyers
                                                discover your business —
                                                directory, marketplace, or
                                                campaign landing pages.
                                            </p>
                                        </div>
                                        {progress.has_channel_presence && (
                                            <StatusBadge
                                                label="Published"
                                                tone="success"
                                            />
                                        )}
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveChannel('directory')
                                            }
                                            className={`group rounded border p-4 text-start transition-all duration-150 ${
                                                activeChannel === 'directory'
                                                    ? 'border-primary bg-card shadow-xs'
                                                    : 'border-border bg-secondary/25 hover:border-primary/60 hover:bg-card'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <Building2 className="size-5 text-primary" />
                                                {channelDecisions.directory !==
                                                    'pending' && (
                                                    <StatusBadge
                                                        label={
                                                            channelDecisions.directory ===
                                                            'done'
                                                                ? 'Published'
                                                                : 'Later'
                                                        }
                                                        tone={
                                                            channelDecisions.directory ===
                                                            'done'
                                                                ? 'success'
                                                                : 'neutral'
                                                        }
                                                    />
                                                )}
                                            </div>
                                            <h3 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary">
                                                Business Directory
                                            </h3>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Add tagline, wilaya & contact
                                                details for public discovery.
                                            </p>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveChannel('marketplace')
                                            }
                                            className={`group rounded border p-4 text-start transition-all duration-150 ${
                                                activeChannel === 'marketplace'
                                                    ? 'border-primary bg-card shadow-xs'
                                                    : 'border-border bg-secondary/25 hover:border-primary/60 hover:bg-card'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <ShoppingBag className="size-5 text-primary" />
                                                {channelDecisions.marketplace !==
                                                    'pending' && (
                                                    <StatusBadge
                                                        label={
                                                            channelDecisions.marketplace ===
                                                            'done'
                                                                ? 'Confirmed'
                                                                : 'Later'
                                                        }
                                                        tone={
                                                            channelDecisions.marketplace ===
                                                            'done'
                                                                ? 'success'
                                                                : 'neutral'
                                                        }
                                                    />
                                                )}
                                            </div>
                                            <h3 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary">
                                                Marketplace Opt-In
                                            </h3>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Toggle Marketplace publishing on
                                                any product in one click.
                                            </p>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setActiveChannel('landing_page')
                                            }
                                            className={`group rounded border p-4 text-start transition-all duration-150 ${
                                                activeChannel === 'landing_page'
                                                    ? 'border-primary bg-card shadow-xs'
                                                    : 'border-border bg-secondary/25 hover:border-primary/60 hover:bg-card'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <Megaphone className="size-5 text-primary" />
                                                {channelDecisions.landing_page !==
                                                    'pending' && (
                                                    <StatusBadge
                                                        label={
                                                            channelDecisions.landing_page ===
                                                            'done'
                                                                ? 'Created'
                                                                : 'Later'
                                                        }
                                                        tone={
                                                            channelDecisions.landing_page ===
                                                            'done'
                                                                ? 'success'
                                                                : 'neutral'
                                                        }
                                                    />
                                                )}
                                            </div>
                                            <h3 className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary">
                                                Campaign Landing Page
                                            </h3>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Launch a promo page with UTM
                                                tracking for TikTok or Meta ads.
                                            </p>
                                        </button>
                                    </div>

                                    {/* Inline Channel Panel */}
                                    <div
                                        key={activeChannel}
                                        className="animate-in rounded border border-border bg-secondary/25 p-5 duration-200 fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
                                    >
                                        {activeChannel === 'directory' && (
                                            <form
                                                onSubmit={
                                                    handleSaveBusinessProfile
                                                }
                                                className="space-y-4"
                                            >
                                                <h3 className="text-sm font-semibold text-foreground">
                                                    Publish Business Profile
                                                </h3>

                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="bp_name">
                                                            Business Name
                                                        </Label>
                                                        <Input
                                                            id="bp_name"
                                                            value={
                                                                businessProfileForm
                                                                    .data.name
                                                            }
                                                            onChange={(e) =>
                                                                businessProfileForm.setData(
                                                                    'name',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                businessProfileForm
                                                                    .errors.name
                                                            }
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="bp_wilaya">
                                                            Wilaya
                                                        </Label>
                                                        <Select
                                                            value={
                                                                businessProfileForm
                                                                    .data
                                                                    .wilaya_id
                                                            }
                                                            onValueChange={(
                                                                v,
                                                            ) =>
                                                                businessProfileForm.setData(
                                                                    'wilaya_id',
                                                                    v,
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger
                                                                id="bp_wilaya"
                                                                className="w-full"
                                                            >
                                                                <SelectValue placeholder="Select wilaya" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {(
                                                                    channelData?.wilayas ??
                                                                    []
                                                                ).map((w) => (
                                                                    <SelectItem
                                                                        key={
                                                                            w.id
                                                                        }
                                                                        value={String(
                                                                            w.id,
                                                                        )}
                                                                    >
                                                                        {
                                                                            w.label
                                                                        }
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>

                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="bp_tagline">
                                                            Short Tagline
                                                        </Label>
                                                        <Input
                                                            id="bp_tagline"
                                                            value={
                                                                businessProfileForm
                                                                    .data
                                                                    .tagline
                                                            }
                                                            onChange={(e) =>
                                                                businessProfileForm.setData(
                                                                    'tagline',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Handcrafted goods delivered across 58 wilayas"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="bp_phone">
                                                            Public Phone
                                                        </Label>
                                                        <Input
                                                            id="bp_phone"
                                                            dir="ltr"
                                                            value={
                                                                businessProfileForm
                                                                    .data.phone
                                                            }
                                                            onChange={(e) =>
                                                                businessProfileForm.setData(
                                                                    'phone',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="+213 550 12 34 56"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setChannelDecisions(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    directory:
                                                                        'later',
                                                                }),
                                                            );
                                                            setActiveChannel(
                                                                'marketplace',
                                                            );
                                                        }}
                                                    >
                                                        Do later
                                                    </Button>
                                                    <Button
                                                        type="submit"
                                                        size="sm"
                                                        disabled={
                                                            businessProfileForm.processing
                                                        }
                                                    >
                                                        {businessProfileForm.processing
                                                            ? 'Publishing...'
                                                            : 'Confirm & Publish to Directory'}
                                                    </Button>
                                                </div>
                                            </form>
                                        )}

                                        {activeChannel === 'marketplace' && (
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <h3 className="text-sm font-semibold text-foreground">
                                                        Toggle Marketplace
                                                        Visibility
                                                    </h3>
                                                </div>

                                                {(channelData?.products ?? [])
                                                    .length === 0 ? (
                                                    <p className="text-xs text-muted-foreground">
                                                        Add a product in Step 3
                                                        first, then publish it
                                                        to the Marketplace here.
                                                    </p>
                                                ) : (
                                                    <div className="divide-y divide-border rounded border border-border bg-card">
                                                        {(
                                                            channelData?.products ??
                                                            []
                                                        ).map((item) => (
                                                            <div
                                                                key={item.ulid}
                                                                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                                                            >
                                                                <span className="truncate font-medium text-foreground">
                                                                    {item.name}
                                                                </span>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant={
                                                                        item.is_marketplace_published
                                                                            ? 'default'
                                                                            : 'outline'
                                                                    }
                                                                    onClick={() =>
                                                                        router.patch(
                                                                            toggleMarketplace(
                                                                                item.ulid,
                                                                            )
                                                                                .url,
                                                                            {},
                                                                            {
                                                                                preserveScroll: true,
                                                                            },
                                                                        )
                                                                    }
                                                                >
                                                                    {item.is_marketplace_published
                                                                        ? 'Published'
                                                                        : 'Publish'}
                                                                </Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setChannelDecisions(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    marketplace:
                                                                        'later',
                                                                }),
                                                            );
                                                            setActiveChannel(
                                                                'landing_page',
                                                            );
                                                        }}
                                                    >
                                                        Do later
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={() => {
                                                            setChannelDecisions(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    marketplace:
                                                                        'done',
                                                                }),
                                                            );
                                                            setActiveChannel(
                                                                'landing_page',
                                                            );
                                                        }}
                                                    >
                                                        Confirm Marketplace
                                                    </Button>
                                                </div>
                                            </div>
                                        )}

                                        {activeChannel === 'landing_page' && (
                                            <form
                                                onSubmit={
                                                    handleCreateLandingPage
                                                }
                                                className="space-y-4"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <h3 className="text-sm font-semibold text-foreground">
                                                        Create Campaign Landing
                                                        Page
                                                    </h3>
                                                </div>

                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="lp_product">
                                                            Product
                                                        </Label>
                                                        <Select
                                                            value={
                                                                landingPageForm
                                                                    .data
                                                                    .product_id
                                                            }
                                                            onValueChange={(
                                                                v,
                                                            ) =>
                                                                landingPageForm.setData(
                                                                    'product_id',
                                                                    v,
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger
                                                                id="lp_product"
                                                                className="w-full"
                                                            >
                                                                <SelectValue placeholder="Select product" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {(
                                                                    channelData?.products ??
                                                                    []
                                                                ).map((p) => (
                                                                    <SelectItem
                                                                        key={
                                                                            p.id
                                                                        }
                                                                        value={String(
                                                                            p.id,
                                                                        )}
                                                                    >
                                                                        {p.name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="lp_title">
                                                            Campaign Title
                                                        </Label>
                                                        <Input
                                                            id="lp_title"
                                                            value={
                                                                landingPageForm
                                                                    .data.title
                                                            }
                                                            onChange={(e) => {
                                                                const v =
                                                                    e.target
                                                                        .value;
                                                                landingPageForm.setData(
                                                                    'title',
                                                                    v,
                                                                );
                                                                if (
                                                                    !landingPageForm
                                                                        .data
                                                                        .slug
                                                                ) {
                                                                    landingPageForm.setData(
                                                                        'slug',
                                                                        slugify(
                                                                            v,
                                                                        ),
                                                                    );
                                                                }
                                                            }}
                                                            placeholder="Eid Special Offer"
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                landingPageForm
                                                                    .errors
                                                                    .title
                                                            }
                                                        />
                                                    </div>
                                                </div>

                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="lp_headline">
                                                            Hero Headline
                                                        </Label>
                                                        <Input
                                                            id="lp_headline"
                                                            value={
                                                                landingPageForm
                                                                    .data
                                                                    .headline
                                                            }
                                                            onChange={(e) =>
                                                                landingPageForm.setData(
                                                                    'headline',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="Save 20% Today — Pay on Delivery"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="lp_promo">
                                                            Promo Price DZD
                                                            (optional)
                                                        </Label>
                                                        <Input
                                                            id="lp_promo"
                                                            type="number"
                                                            min="0"
                                                            dir="ltr"
                                                            value={
                                                                landingPageForm
                                                                    .data
                                                                    .promo_price_dzd
                                                            }
                                                            onChange={(e) =>
                                                                landingPageForm.setData(
                                                                    'promo_price_dzd',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            placeholder="1990"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setChannelDecisions(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    landing_page:
                                                                        'later',
                                                                }),
                                                            );
                                                            setActiveStep(5);
                                                        }}
                                                    >
                                                        Do later
                                                    </Button>
                                                    <Button
                                                        type="submit"
                                                        size="sm"
                                                        disabled={
                                                            landingPageForm.processing ||
                                                            !landingPageForm
                                                                .data.product_id
                                                        }
                                                    >
                                                        {landingPageForm.processing
                                                            ? 'Launching...'
                                                            : 'Confirm & Launch Page'}
                                                    </Button>
                                                </div>
                                            </form>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => setActiveStep(3)}
                                        >
                                            <ArrowLeft className="me-1.5 size-4" />
                                            Back
                                        </Button>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setActiveStep(5)}
                                            >
                                                Do this later
                                            </Button>
                                            <Button
                                                type="button"
                                                onClick={() => setActiveStep(5)}
                                            >
                                                Confirm &amp; Continue
                                                <ArrowRight className="ms-1.5 size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* STEP 5 */}
                            {activeStep === 5 && (
                                <div className="space-y-6">
                                    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                                        <div>
                                            <span className="text-xs font-medium text-primary">
                                                Step 5 of 5
                                            </span>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                Receive or Create Your First COD
                                                Order
                                            </h2>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                Test a real Cash on Delivery
                                                order to watch stock
                                                reservation, confirmation
                                                queues, and notifications fire
                                                together.
                                            </p>
                                        </div>
                                        {progress.has_order && (
                                            <StatusBadge
                                                label={`${progress.orders_count} Order${progress.orders_count === 1 ? '' : 's'}`}
                                                tone="success"
                                            />
                                        )}
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="flex flex-col justify-between rounded border border-border bg-secondary/25 p-5">
                                            <div>
                                                <Rocket className="size-5 text-primary" />
                                                <h3 className="mt-3 text-sm font-semibold text-foreground">
                                                    Create a Manual Order
                                                </h3>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Log a phone or WhatsApp COD
                                                    order directly from your
                                                    merchant dashboard.
                                                </p>
                                            </div>
                                            <div className="mt-4">
                                                <Button size="sm" asChild>
                                                    <Link
                                                        href={
                                                            ordersCreate().url
                                                        }
                                                    >
                                                        New Manual Order
                                                        <ArrowRight className="ms-1.5 size-3.5" />
                                                    </Link>
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="flex flex-col justify-between rounded border border-border bg-secondary/25 p-5">
                                            <div>
                                                <Store className="size-5 text-primary" />
                                                <h3 className="mt-3 text-sm font-semibold text-foreground">
                                                    Test Your Public Storefront
                                                </h3>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Place a test order as a
                                                    guest buyer and follow the
                                                    tracking page.
                                                </p>
                                            </div>
                                            <div className="mt-4">
                                                {progress.first_store ? (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={
                                                                storefrontHome(
                                                                    progress
                                                                        .first_store
                                                                        .subdomain,
                                                                ).url
                                                            }
                                                        >
                                                            <ExternalLink className="me-1.5 size-3.5" />
                                                            Open /s/
                                                            {
                                                                progress
                                                                    .first_store
                                                                    .subdomain
                                                            }
                                                        </Link>
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            setActiveStep(2)
                                                        }
                                                    >
                                                        Create Store First
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-border pt-4">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => setActiveStep(4)}
                                        >
                                            <ArrowLeft className="me-1.5 size-4" />
                                            Back
                                        </Button>
                                        <div className="flex gap-2">
                                            <Button variant="outline" asChild>
                                                <Link href={ordersIndex().url}>
                                                    View Orders
                                                </Link>
                                            </Button>
                                            <Button asChild>
                                                <Link href={dashboard().url}>
                                                    Open Analytics Dashboard
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

GettingStarted.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Setup Guide', href: gettingStarted() },
    ],
};
