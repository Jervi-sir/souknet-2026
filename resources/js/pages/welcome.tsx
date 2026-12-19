import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Banknote,
    Building2,
    CheckCircle2,
    Headset,
    LifeBuoy,
    Megaphone,
    ShoppingBag,
    Store,
    Truck,
} from 'lucide-react';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import { dashboard, login, register } from '@/routes';
import { auth as agentAuth } from '@/routes/agent';
import {
    index as directoryIndex,
    show as directoryShow,
} from '@/routes/directory';
import {
    index as marketplaceIndex,
    show as marketplaceShow,
} from '@/routes/marketplace';

type FeaturedBusiness = {
    slug: string;
    name: string;
    tagline: string | null;
    wilaya: string | null;
    category: string | null;
    is_verified: boolean;
};

type FeaturedProduct = {
    ulid: string;
    name: string;
    merchant_name: string;
    price_minor: number;
    currency_code: string;
};

type WelcomeProps = {
    canRegister?: boolean;
    stats?: {
        wilayas_count: number;
        businesses_count: number;
        marketplace_products_count: number;
    };
    featuredBusinesses?: FeaturedBusiness[];
    featuredProducts?: FeaturedProduct[];
};

const MODULES = [
    {
        icon: Store,
        title: 'Storefronts & Campaign Pages',
        description:
            'Launch fast mobile COD storefronts and single-product landing pages with built-in UTM attribution and server-verified promo pricing.',
    },
    {
        icon: ShoppingBag,
        title: 'Public Marketplace',
        description:
            'Opt individual catalog products into Souknet Marketplace with independent per-merchant COD checkout and shared stock protection.',
    },
    {
        icon: Building2,
        title: 'Algerian Business Directory',
        description:
            'Publish a verified public profile discoverable by wilaya and category—even before opening an online store.',
    },
    {
        icon: Headset,
        title: 'Fair Confirmation & Follow-Up',
        description:
            'Run your own call team or tap Souknet shared agents with round-robin fairness, SLA timeouts, and immutable attempt logs.',
    },
    {
        icon: Truck,
        title: 'Multi-Carrier Delivery Sync',
        description:
            'Dispatch parcels to Yalidine, ZR Express, and more with encrypted credentials, idempotent creation, and automated status sync.',
    },
    {
        icon: Banknote,
        title: 'COD Ledger & Reconciliation',
        description:
            'Track every dinar held by carriers and reconcile cash remittances against expected order totals with zero silent discrepancies.',
    },
];

export default function Welcome({
    canRegister = true,
    stats = {
        wilayas_count: 58,
        businesses_count: 0,
        marketplace_products_count: 0,
    },
    featuredBusinesses = [],
    featuredProducts = [],
}: WelcomeProps) {
    const { auth } = usePage().props;

    return (
        <PublicLayout brandTitle="Souknet">
            <Head title="Souknet — Algerian Business & COD Commerce Ecosystem" />

            {/* Editorial Hero */}
            <section className="border-b border-border py-12 md:py-20">
                <div className="max-w-3xl space-y-6">
                    <div className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        <span>Algeria COD Commerce Infrastructure</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                            {stats.wilayas_count} Wilayas
                        </span>
                    </div>

                    <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
                        Run your entire Algerian COD business from one calm
                        operating system.
                    </h1>

                    <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Souknet connects your business directory profile,
                        storefronts, campaign landing pages, marketplace
                        listings, call confirmation, carrier dispatch, and COD
                        cash reconciliation on one multi-tenant foundation.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                        {auth.user ? (
                            <Button size="lg" asChild>
                                <Link href={dashboard().url}>
                                    Open Dashboard
                                    <ArrowRight className="ms-2 size-4" />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                {canRegister && (
                                    <Button size="lg" asChild>
                                        <Link href={register().url}>
                                            Create Your Organization
                                            <ArrowRight className="ms-2 size-4" />
                                        </Link>
                                    </Button>
                                )}
                                <Button size="lg" variant="outline" asChild>
                                    <Link href={login().url}>Sign In</Link>
                                </Button>
                            </>
                        )}
                        <Button size="lg" variant="ghost" asChild>
                            <Link href={marketplaceIndex().url}>
                                Browse Marketplace
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Live Factual Ecosystem Metrics */}
                <div className="mt-12 grid grid-cols-2 gap-6 border-t border-border pt-8 sm:grid-cols-4">
                    <div>
                        <div className="text-2xl font-semibold text-foreground tabular-nums">
                            {stats.wilayas_count}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Algerian Wilayas Covered
                        </div>
                    </div>
                    <div>
                        <div className="text-2xl font-semibold text-foreground tabular-nums">
                            {stats.businesses_count}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Published Businesses
                        </div>
                    </div>
                    <div>
                        <div className="text-2xl font-semibold text-foreground tabular-nums">
                            {stats.marketplace_products_count}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Marketplace Products
                        </div>
                    </div>
                    <div>
                        <div className="text-2xl font-semibold text-foreground">
                            AR · FR · EN
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Native RTL & Multilingual
                        </div>
                    </div>
                </div>
            </section>

            {/* Modular Platform Capabilities */}
            <section className="border-b border-border py-14 md:py-16">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                            Adopt only the modules you need
                        </h2>
                        <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
                            Every module shares one inventory ledger, one
                            central order model, and strict organization-level
                            isolation.
                        </p>
                    </div>
                    <Link
                        href={directoryIndex().url}
                        className="inline-flex items-center text-sm font-medium text-primary hover:underline"
                    >
                        Explore Directory
                        <ArrowRight className="ms-1.5 size-4" />
                    </Link>
                </div>

                <div className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                    {MODULES.map((mod) => {
                        const Icon = mod.icon;

                        return (
                            <div
                                key={mod.title}
                                className="border-t border-border pt-5"
                            >
                                <div className="flex items-center gap-2.5 text-foreground">
                                    <Icon className="size-4 text-primary" />
                                    <h3 className="text-sm font-semibold">
                                        {mod.title}
                                    </h3>
                                </div>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {mod.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Live Marketplace Preview */}
            {featuredProducts.length > 0 && (
                <section className="border-b border-border py-14 md:py-16">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                                Live on Souknet Marketplace
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Order directly from verified Algerian merchants
                                with Cash on Delivery.
                            </p>
                        </div>
                        <Link
                            href={marketplaceIndex().url}
                            className="inline-flex items-center text-sm font-medium text-primary hover:underline"
                        >
                            View all
                            <ArrowRight className="ms-1.5 size-4" />
                        </Link>
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {featuredProducts.map((product) => (
                            <Link
                                key={product.ulid}
                                href={marketplaceShow(product.ulid).url}
                                className="group flex flex-col justify-between rounded border border-border bg-card p-5 transition-colors hover:border-primary/50"
                            >
                                <div>
                                    <div className="text-xs text-muted-foreground">
                                        {product.merchant_name}
                                    </div>
                                    <h3 className="mt-1.5 font-medium text-foreground group-hover:text-primary">
                                        {product.name}
                                    </h3>
                                </div>
                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                                    <MoneyDisplay
                                        amountMinor={product.price_minor}
                                        currency={product.currency_code}
                                        className="text-sm font-semibold text-foreground"
                                    />
                                    <span className="text-xs font-medium text-primary">
                                        Order COD
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Live Directory Preview */}
            {featuredBusinesses.length > 0 && (
                <section className="border-b border-border py-14 md:py-16">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                                Verified Algerian Businesses
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Discover local brands and suppliers across the
                                national directory.
                            </p>
                        </div>
                        <Link
                            href={directoryIndex().url}
                            className="inline-flex items-center text-sm font-medium text-primary hover:underline"
                        >
                            All businesses
                            <ArrowRight className="ms-1.5 size-4" />
                        </Link>
                    </div>

                    <div className="mt-6 grid gap-4 md:grid-cols-3">
                        {featuredBusinesses.map((biz) => (
                            <Link
                                key={biz.slug}
                                href={directoryShow(biz.slug).url}
                                className="group rounded border border-border bg-card p-5 transition-colors hover:border-primary/50"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-semibold text-foreground group-hover:text-primary">
                                        {biz.name}
                                    </h3>
                                    {biz.is_verified && (
                                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                                    )}
                                </div>
                                {biz.tagline && (
                                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                        {biz.tagline}
                                    </p>
                                )}
                                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    {biz.wilaya && <span>{biz.wilaya}</span>}
                                    {biz.wilaya && biz.category && (
                                        <span aria-hidden="true">·</span>
                                    )}
                                    {biz.category && (
                                        <span>{biz.category}</span>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Become an Agent (Confirmateur / Suivi) */}
            <section className="border-b border-border py-14 md:py-16">
                <div className="grid gap-8 rounded border border-border bg-card p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-3 lg:col-span-7">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-primary">
                            <Headset className="size-3.5" />
                            <span>Souknet Operations Network</span>
                        </div>
                        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                            Become a Confirmation or Follow-Up Agent
                        </h2>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Work with Algerian e-commerce brands as an{' '}
                            <span className="font-medium text-foreground">
                                Agent Confirmateur
                            </span>{' '}
                            or{' '}
                            <span className="font-medium text-foreground">
                                Agent de Suivi
                            </span>
                            . Process fair-assigned COD queues from one focused
                            workspace.
                        </p>
                        <div className="grid gap-3 pt-2 sm:grid-cols-2">
                            <div className="rounded border border-border bg-secondary/35 p-3.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <Headset className="size-3.5 text-primary" />
                                    Confirmateur (Confirmation)
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Verify buyer orders by phone, confirm
                                    wilaya/stop-desk details, and suggest store
                                    upsells.
                                </p>
                            </div>
                            <div className="rounded border border-border bg-secondary/35 p-3.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <LifeBuoy className="size-3.5 text-primary" />
                                    Suivi (Delivery Follow-Up)
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Handle delivery exceptions, reschedule
                                    attempts, and reduce return rates across
                                    carriers.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-start gap-3 rounded border border-border bg-secondary/30 p-5 lg:col-span-5">
                        <div className="text-sm font-semibold text-foreground">
                            Ready to join the agent workspace?
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Sign in or apply through the dedicated Agent Portal
                            to join merchant teams or Souknet&apos;s shared
                            confirmation &amp; follow-up pools.
                        </p>
                        <div className="flex flex-wrap gap-2.5 pt-1">
                            <Button asChild>
                                <Link href={agentAuth().url}>
                                    <Headset className="me-1.5 size-4" />
                                    Become an Agent
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href={agentAuth().url}>
                                    Agent Sign In
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Become an Agent (Confirmateur / Suivi) */}
            <section className="border-b border-border py-14 md:py-16">
                <div className="grid gap-8 rounded border border-border bg-card p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-3 lg:col-span-7">
                        <div className="inline-flex items-center gap-2 text-xs font-medium text-primary">
                            <Headset className="size-3.5" />
                            <span>Souknet Operations Network</span>
                        </div>
                        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                            Become a Confirmation or Follow-Up Agent
                        </h2>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                            Work with Algerian e-commerce brands as an{' '}
                            <span className="font-medium text-foreground">
                                Agent Confirmateur
                            </span>{' '}
                            or{' '}
                            <span className="font-medium text-foreground">
                                Agent de Suivi
                            </span>
                            . Process fair-assigned COD queues from one focused
                            workspace.
                        </p>
                        <div className="grid gap-3 pt-2 sm:grid-cols-2">
                            <div className="rounded border border-border bg-secondary/35 p-3.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <Headset className="size-3.5 text-primary" />
                                    Confirmateur (Confirmation)
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Verify buyer orders by phone, confirm
                                    wilaya/stop-desk details, and suggest store
                                    upsells.
                                </p>
                            </div>
                            <div className="rounded border border-border bg-secondary/35 p-3.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                    <LifeBuoy className="size-3.5 text-primary" />
                                    Suivi (Delivery Follow-Up)
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Handle delivery exceptions, reschedule
                                    attempts, and reduce return rates across
                                    carriers.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-start gap-3 rounded border border-border bg-secondary/30 p-5 lg:col-span-5">
                        <div className="text-sm font-semibold text-foreground">
                            Ready to join the agent workspace?
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Sign in or apply through the dedicated Agent Portal
                            to join merchant teams or Souknet&apos;s shared
                            confirmation &amp; follow-up pools.
                        </p>
                        <div className="flex flex-wrap gap-2.5 pt-1">
                            <Button asChild>
                                <Link href={agentAuth().url}>
                                    <Headset className="me-1.5 size-4" />
                                    Become an Agent
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href={agentAuth().url}>Agent Sign In</Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Closing CTA */}
            <section className="py-14 md:py-16">
                <div className="flex flex-col items-start justify-between gap-6 rounded border border-border bg-secondary/50 p-6 sm:flex-row sm:items-center sm:p-8">
                    <div className="max-w-xl">
                        <div className="flex items-center gap-2 text-xs font-medium text-primary">
                            <Megaphone className="size-3.5" />
                            <span>Ready in under 2 minutes</span>
                        </div>
                        <h2 className="mt-2 text-xl font-semibold text-foreground">
                            Launch your Algerian COD operations on Souknet
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Start on the Free plan with a Business Directory
                            profile, or scale to storefronts, confirmation
                            queues, and carrier sync.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {auth.user ? (
                            <Button asChild>
                                <Link href={dashboard().url}>
                                    Go to Dashboard
                                </Link>
                            </Button>
                        ) : (
                            <>
                                {canRegister && (
                                    <Button asChild>
                                        <Link href={register().url}>
                                            Get Started Free
                                        </Link>
                                    </Button>
                                )}
                                <Button variant="outline" asChild>
                                    <Link href={marketplaceIndex().url}>
                                        Explore Marketplace
                                    </Link>
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
