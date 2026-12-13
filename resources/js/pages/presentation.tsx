import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Bot,
    Boxes,
    Building2,
    CheckCircle2,
    Cpu,
    Globe,
    Headset,
    Layers,
    LifeBuoy,
    Package,
    PhoneCall,
    Plug,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Store,
    Truck,
    Workflow,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PublicLayout } from '@/layouts/public-layout';
import { cn } from '@/lib/utils';
import { dashboard, register } from '@/routes';
import { auth as agentAuth } from '@/routes/agent';
import { auth as customerAuth } from '@/routes/customer';
import { index as directoryIndex } from '@/routes/directory';
import { index as marketplaceIndex } from '@/routes/marketplace';

type PresentationProps = {
    metrics: {
        organizations: number;
        stores: number;
        products: number;
        agents: number;
        customers: number;
        orders: number;
        directory: number;
        marketplace: number;
    };
};

type Chapter = {
    id: string;
    step: string;
    title: string;
    shortTitle: string;
    badge: 'Live' | 'Live + Roadmap' | 'Roadmap';
    icon: typeof Building2;
    summary: string;
    highlights: string[];
    howItWorks: Array<{ label: string; detail: string }>;
    cta?: { label: string; href: string };
};

const LIFECYCLE_FLOW = [
    {
        step: '01',
        title: 'Order Capture',
        subtitle: 'Storefront · Marketplace · Shopify / Woo / Sheets',
        icon: ShoppingBag,
    },
    {
        step: '02',
        title: 'Stock Reserve',
        subtitle: 'Atomic warehouse reservation (zero overselling)',
        icon: Boxes,
    },
    {
        step: '03',
        title: 'Confirmateur / AI',
        subtitle: 'Fair-assigned human agent or Caller AI verification',
        icon: Headset,
    },
    {
        step: '04',
        title: 'Fulfillment',
        subtitle: 'Warehouse packing & dispatch stock consumption',
        icon: Package,
    },
    {
        step: '05',
        title: 'Delivery',
        subtitle: 'Yalidine / ZR Express / Self-Delivery (Home or Desk)',
        icon: Truck,
    },
    {
        step: '06',
        title: 'Suivi & COD',
        subtitle: 'Exception follow-up & COD cash settlement ledger',
        icon: LifeBuoy,
    },
];

export default function Presentation({ metrics }: PresentationProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const [viewMode, setViewMode] = useState<'walkthrough' | 'all'>(
        'walkthrough',
    );

    const chapters: Chapter[] = [
        {
            id: 'organizations',
            step: '01',
            title: 'Organizations & Multi-Tenant Identity',
            shortTitle: 'Organizations',
            badge: 'Live',
            icon: Building2,
            summary:
                'Every business operates inside a strictly isolated tenant Organization with multi-org user memberships, granular RBAC roles, and enterprise authentication (2FA & Passkeys).',
            highlights: [
                'Single user account can belong to multiple organizations with different roles per org',
                '12 specialized roles: Owner, Admin, Store Manager, Sales, Catalog, Inventory, Delivery, Confirmateur, Suivi, Accountant',
                'Hard backend tenant isolation across HTTP, queued jobs, webhooks, and analytics',
                'Isolated Organization Mode vs Store View workspace switching',
            ],
            howItWorks: [
                {
                    label: 'Modular Adoption',
                    detail: 'Join only for the Directory, only for Storefronts, or run the full COD operations stack.',
                },
                {
                    label: 'Security & Audit',
                    detail: 'Every sensitive action is policy-authorized and written to an immutable audit log.',
                },
            ],
            cta: { label: 'Open Merchant Dashboard', href: dashboard().url },
        },
        {
            id: 'stores',
            step: '02',
            title: 'Stores, Storefront Builder & Fast COD Cart',
            shortTitle: 'Stores',
            badge: 'Live',
            icon: Store,
            summary:
                'Organizations can run 1 to many independent stores, each with its own subdomain (/s/{slug}), visual themes, storefront builder designs, landing pages, and mobile-first COD quick checkout.',
            highlights: [
                'Multiple stores per organization with dedicated store-scoped dashboards',
                'Fast COD product checkout with 58 wilayas, communes, Home vs Stop Desk selector, and live total calculation',
                'Multiple storefront designs & product themes with live preview before publishing',
                'Single-product campaign landing pages with UTM tracking',
            ],
            howItWorks: [
                {
                    label: 'Store Lifecycle',
                    detail: 'Draft preview for org members → Publish to public shoppers → Disable before deletion (historical orders always preserved).',
                },
                {
                    label: 'Traffic Attribution',
                    detail: 'Run multiple storefront designs and compare views & conversion performance.',
                },
            ],
            cta: { label: 'Create a Store', href: register().url },
        },
        {
            id: 'warehousing',
            step: '03',
            title: 'Products & Warehousing (Inventory Engine)',
            shortTitle: 'Products & Warehouse',
            badge: 'Live',
            icon: Boxes,
            summary:
                'Centralized product catalog with variants, SKUs, shipping weights, and a concurrency-safe warehouse ledger separating physical, reserved, and damaged stock.',
            highlights: [
                'Every product supports variants (size, color, options) with per-variant SKU & DZD pricing',
                'PostgreSQL row-level locking prevents race conditions and overselling on flash sales',
                'Stock automatically reserves on order creation, releases on cancel, and consumes on dispatch',
                'Full stock movement ledger + returned-item inspection (restock vs damaged)',
            ],
            howItWorks: [
                {
                    label: 'Available Qty Formula',
                    detail: 'Available = Physical − Reserved − Damaged, enforced atomically inside DB transactions.',
                },
                {
                    label: 'Multi-Channel Publishing',
                    detail: 'Publish products selectively to specific stores and optionally opt into Souknet Marketplace.',
                },
            ],
        },
        {
            id: 'orders',
            step: '04',
            title: 'Central Orders & 5 Independent Lifecycles',
            shortTitle: 'Orders',
            badge: 'Live',
            icon: ShoppingBag,
            summary:
                'Orders from Storefronts, Marketplace, Landing Pages, Manual Entry, and External Integrations converge into one unified Order Engine with 5 separated operational lifecycles.',
            highlights: [
                'Separated states: Commercial, Confirmation, Fulfillment, Delivery, and Payment (COD)',
                'Immutable product & customer snapshots preserve financial accuracy forever',
                'Pre-dispatch editable cart & customer info with atomic stock re-reservation',
                'One-click Quick Call button + full operational timeline on every order',
            ],
            howItWorks: [
                {
                    label: 'Deduplicated Customers',
                    detail: 'Returning shoppers are automatically matched by normalized Algerian phone (+213...) without altering old orders.',
                },
                {
                    label: 'Guest Tracking',
                    detail: 'Every order gets a non-enumerable ULID tracking link (/orders/{ulid}/track).',
                },
            ],
        },
        {
            id: 'agents',
            step: '05',
            title: 'Confirmateur & Suivi Agent Operations',
            shortTitle: 'Confirmateur & Suivi',
            badge: 'Live',
            icon: Headset,
            summary:
                'Dedicated Agent Portal (/agent/auth) with strict role isolation between Confirmateur (order confirmation) and Suivi (delivery exception follow-up), powered by fair round-robin assignment.',
            highlights: [
                'Supports both merchant-employed agents and Souknet platform-shared agent pools',
                'Starvation-free tenant round-robin ensures small merchants get fair confirmation speed alongside large merchants',
                'Confirmateur Workspace: live availability toggle, call outcomes, callbacks, and Confirmed Orders history',
                'Suivi Workspace: carrier tracking timeline, customer/carrier contact logging, and Resolved Cases history',
            ],
            howItWorks: [
                {
                    label: 'Auto-Expiry & Priority',
                    detail: 'Untreated assignments expire automatically and requeue with priority boost so no order is forgotten.',
                },
                {
                    label: 'Store Scoping',
                    detail: 'Organization agents can be scoped to specific stores or handle the entire organization.',
                },
            ],
            cta: { label: 'Open Agent Portal', href: agentAuth().url },
        },
        {
            id: 'delivery',
            step: '06',
            title: 'Delivery Integrator & Self-Delivery',
            shortTitle: 'Delivery',
            badge: 'Live',
            icon: Truck,
            summary:
                'Capability-based multi-carrier delivery architecture for Algerian carriers (Yalidine, ZR Express, and extensible drivers) plus full support for merchant Self-Delivery.',
            highlights: [
                'Encrypted merchant-owned carrier API credentials per organization',
                'Account-centric scheduled tracking sync isolates rate limits and failing carrier APIs',
                'Normalized delivery statuses across carriers (In Transit, Out for Delivery, Stop Desk, Delivered, Returning)',
                'Self-Delivery mode for local couriers and in-house delivery fleets with manual status progression',
            ],
            howItWorks: [
                {
                    label: 'Automatic Follow-Up Trigger',
                    detail: 'When a carrier reports delivery_failed or returning, Souknet automatically opens a Suivi case.',
                },
                {
                    label: 'Home & Stop Desk',
                    detail: 'First-class support for Algerian stop-desk pickup points and home delivery across all 58 wilayas.',
                },
            ],
        },
        {
            id: 'integrator',
            step: '07',
            title: 'External Store Integrator (Omnichannel Sync)',
            shortTitle: 'Store Integrator',
            badge: 'Live',
            icon: Plug,
            summary:
                'Already selling on Shopify, WooCommerce, Google Sheets, or a custom site? Connect them in minutes: sync all existing orders first, then receive new orders in real time via webhooks.',
            highlights: [
                'One-click Initial Historical Sync pulls existing orders from Shopify, WooCommerce, Google Sheets CSV, or JSON APIs',
                'Real-time HMAC / secret-verified webhook receiver (/api/webhooks/integrations/{ulid})',
                'Idempotent deduplication via external_reference guarantees zero duplicate orders',
                'SKU matching with optional fallback variant + ready-to-copy Google Apps Script & cURL snippets',
            ],
            howItWorks: [
                {
                    label: 'Step 1: Backfill',
                    detail: 'Connect your store URL & API key to import all existing orders into Souknet.',
                },
                {
                    label: 'Step 2: Real-Time',
                    detail: 'Paste your Souknet webhook URL into Shopify/WooCommerce/Sheets to stream new orders continuously.',
                },
            ],
        },
        {
            id: 'ecosystem',
            step: '08',
            title: 'Marketplace, Business Directory & Customer Portal',
            shortTitle: 'Ecosystem',
            badge: 'Live',
            icon: Globe,
            summary:
                'A connected Algerian commerce ecosystem: discover verified suppliers across 58 wilayas in the Business Directory, shop opted-in products on the Marketplace, and track everything in the Customer Portal.',
            highlights: [
                'Public Business Directory filterable by category, wilaya, and Platform-Verified badge',
                'Souknet Marketplace with explicit merchant opt-in and independent per-merchant COD checkout',
                'Customer Portal (/customer/auth & /customer/dashboard): sign in by phone or email to view all orders across every store',
                'Seamless customer browsing: Marketplace and Directory stay inside the Customer Dashboard layout',
            ],
            howItWorks: [
                {
                    label: 'Phone-Linked History',
                    detail: 'Orders placed as a guest automatically appear in the shopper’s Customer Dashboard once they register with their phone.',
                },
                {
                    label: 'Cross-Ecosystem Launcher',
                    detail: 'Global floating Ecosystem switcher lets users move between Directory, Marketplace, and their workspaces.',
                },
            ],
            cta: { label: 'Explore Marketplace', href: marketplaceIndex().url },
        },
        {
            id: 'analytics',
            step: '09',
            title: 'Analytics, COD Finance & Modular Billing',
            shortTitle: 'Analytics & Finance',
            badge: 'Live',
            icon: BarChart3,
            summary:
                'Real-time operational visibility paired with integer-exact DZD cash-on-delivery settlement tracking and modular subscription entitlements.',
            highlights: [
                'Live merchant dashboard analytics: order volume, confirmation rate, delivery rate, and revenue in exact DZD',
                'COD Finance ledger: reconcile carrier cash remittances against delivered shipments',
                'Modular Billing & Entitlements: unlock features (Storefront, Shared Confirmation, Delivery Sync) independently of RBAC roles',
                'Platform Admin Console for organization moderation, directory verification, and shared agent pool oversight',
            ],
            howItWorks: [
                {
                    label: 'Zero Floating-Point Drift',
                    detail: 'All prices, delivery fees, discounts, and remittances are stored in integer minor units (centimes).',
                },
                {
                    label: 'Tenant-Safe Reporting',
                    detail: 'All metrics strictly scope to the active organization and selected store.',
                },
            ],
        },
        {
            id: 'ai-automation',
            step: '10',
            title: 'Automation, AI & Caller AI',
            shortTitle: 'AI & Automation',
            badge: 'Live + Roadmap',
            icon: Bot,
            summary:
                'Souknet automates repetitive COD workflows today via scheduled engines and webhooks — and is architected to plug in AI-powered Caller AI voice confirmation and smart routing next.',
            highlights: [
                'Live Automation: Scheduled confirmation dispatch, stale assignment expiry, carrier tracking sync, and auto-follow-up case creation',
                'Live Webhook Automation: Instant order ingestion from Shopify, WooCommerce, Google Sheets, and n8n/Zapier',
                'AI Caller (Next): Automated Arabic/Darija & French voice calls to confirm COD orders, verify wilaya/commune, and escalate uncertain cases to human confirmateurs',
                'AI Operations Copilot (Next): Fraud/return-risk scoring by phone history, smart WhatsApp/SMS confirmation flows, and automated carrier selection by wilaya delivery rate',
            ],
            howItWorks: [
                {
                    label: 'Human + AI Hybrid',
                    detail: 'Caller AI handles first-pass confirmation calls in seconds; complex edits or callbacks seamlessly route to human Confirmateur agents.',
                },
                {
                    label: 'Event-Driven Core',
                    detail: 'Domain events (OrderCreated, OrderConfirmed, DeliveryFailed) make plugging in AI agents, WhatsApp, and Reverb real-time updates clean and decoupled.',
                },
            ],
        },
    ];

    const activeChapter = chapters[activeIndex] ?? chapters[0];
    const ActiveIcon = activeChapter.icon;

    const badgeTone = (badge: Chapter['badge']) =>
        badge === 'Live'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';

    return (
        <PublicLayout>
            <Head title="Souknet — Platform Walkthrough & Architecture" />

            <div className="w-full space-y-10 pb-12">
                {/* Hero */}
                <section className="space-y-6 border-b border-border pt-2 pb-8">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="max-w-3xl space-y-3">
                            <div className="inline-flex items-center gap-2 rounded-[3px] border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                                <Sparkles className="size-3.5 text-primary" />
                                <span>Platform Walkthrough</span>
                                <span aria-hidden="true">·</span>
                                <span>Algeria COD-First Ecosystem</span>
                            </div>

                            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                                Everything powering Souknet — from storefront to
                                confirmation, warehousing, delivery & AI.
                            </h1>

                            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                Walk through all 10 modular pillars of Souknet.
                                Businesses can adopt a single module or run
                                their entire multi-store Algerian COD operation
                                on one unified platform.
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="inline-flex rounded-lg border border-border bg-secondary/40 p-1">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('walkthrough')}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                        viewMode === 'walkthrough'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    Step-by-Step
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('all')}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                                        viewMode === 'all'
                                            ? 'bg-background text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    Full Overview
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Live Database Metrics Bar */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
                        {[
                            {
                                label: 'Organizations',
                                value: metrics.organizations,
                            },
                            { label: 'Stores', value: metrics.stores },
                            { label: 'Products', value: metrics.products },
                            { label: 'Agents', value: metrics.agents },
                            { label: 'Customers', value: metrics.customers },
                            { label: 'Orders', value: metrics.orders },
                            { label: 'Directory', value: metrics.directory },
                            {
                                label: 'Marketplace',
                                value: metrics.marketplace,
                            },
                        ].map((stat) => (
                            <div
                                key={stat.label}
                                className="rounded border border-border bg-card px-3 py-2.5"
                            >
                                <div className="text-[11px] text-muted-foreground">
                                    {stat.label}
                                </div>
                                <div className="mt-0.5 text-lg font-semibold text-foreground tabular-nums">
                                    {stat.value.toLocaleString()}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* End-to-End COD Operational Flow */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Workflow className="size-4 text-primary" />
                        <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">
                            End-to-End Order & COD Flow
                        </h2>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                        {LIFECYCLE_FLOW.map((node, idx) => {
                            const Icon = node.icon;
                            return (
                                <div
                                    key={node.step}
                                    className="relative rounded border border-border bg-card p-3.5"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[11px] font-semibold text-primary">
                                            {node.step}
                                        </span>
                                        <Icon className="size-4 text-muted-foreground" />
                                    </div>
                                    <div className="mt-2 text-xs font-semibold text-foreground">
                                        {node.title}
                                    </div>
                                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                                        {node.subtitle}
                                    </p>
                                    {idx < LIFECYCLE_FLOW.length - 1 && (
                                        <ArrowRight className="pointer-events-none absolute -end-2.5 top-1/2 hidden size-4 -translate-y-1/2 text-muted-foreground/60 lg:block rtl:rotate-180" />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Interactive Walkthrough Mode vs Full Overview */}
                {viewMode === 'walkthrough' ? (
                    <section className="grid gap-6 lg:grid-cols-12">
                        {/* Left Chapter Menu */}
                        <aside className="space-y-1.5 lg:col-span-4">
                            <div className="mb-2 flex items-center justify-between px-1">
                                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    Chapters ({activeIndex + 1}/
                                    {chapters.length})
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Click to explore
                                </span>
                            </div>
                            {chapters.map((chapter, idx) => {
                                const Icon = chapter.icon;
                                const isActive = idx === activeIndex;
                                return (
                                    <button
                                        key={chapter.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        className={cn(
                                            'flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-start transition-colors',
                                            isActive
                                                ? 'border-primary bg-primary/5 text-foreground'
                                                : 'border-border bg-card text-muted-foreground hover:bg-secondary/40 hover:text-foreground',
                                        )}
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <span
                                                className={cn(
                                                    'font-mono text-[11px] font-semibold',
                                                    isActive
                                                        ? 'text-primary'
                                                        : 'text-muted-foreground',
                                                )}
                                            >
                                                {chapter.step}
                                            </span>
                                            <Icon className="size-4 shrink-0" />
                                            <span className="truncate text-xs font-medium">
                                                {chapter.shortTitle}
                                            </span>
                                        </div>
                                        <span
                                            className={cn(
                                                'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                                badgeTone(chapter.badge),
                                            )}
                                        >
                                            {chapter.badge}
                                        </span>
                                    </button>
                                );
                            })}
                        </aside>

                        {/* Right Active Chapter Detail Card */}
                        <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-6 lg:col-span-8">
                            <div className="space-y-6">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
                                    <div className="flex items-start gap-3.5">
                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <ActiveIcon className="size-5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-semibold text-primary">
                                                    STEP {activeChapter.step}
                                                </span>
                                                <span
                                                    className={cn(
                                                        'rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                                        badgeTone(
                                                            activeChapter.badge,
                                                        ),
                                                    )}
                                                >
                                                    {activeChapter.badge}
                                                </span>
                                            </div>
                                            <h2 className="mt-1 text-xl font-semibold text-foreground">
                                                {activeChapter.title}
                                            </h2>
                                        </div>
                                    </div>

                                    {activeChapter.cta && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                        >
                                            <Link href={activeChapter.cta.href}>
                                                {activeChapter.cta.label}
                                                <ArrowRight className="ms-1.5 size-3.5 rtl:rotate-180" />
                                            </Link>
                                        </Button>
                                    )}
                                </div>

                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {activeChapter.summary}
                                </p>

                                <div className="space-y-2.5">
                                    <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        Key Capabilities
                                    </h3>
                                    <ul className="grid gap-2.5 sm:grid-cols-2">
                                        {activeChapter.highlights.map(
                                            (item) => (
                                                <li
                                                    key={item}
                                                    className="flex items-start gap-2 rounded border border-border bg-secondary/20 p-3 text-xs leading-relaxed text-foreground"
                                                >
                                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                                                    <span>{item}</span>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    {activeChapter.howItWorks.map((box) => (
                                        <div
                                            key={box.label}
                                            className="rounded border border-border bg-background p-4"
                                        >
                                            <div className="text-xs font-semibold text-foreground">
                                                {box.label}
                                            </div>
                                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                {box.detail}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Prev / Next Walkthrough Controls */}
                            <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={activeIndex === 0}
                                    onClick={() =>
                                        setActiveIndex((prev) =>
                                            Math.max(0, prev - 1),
                                        )
                                    }
                                >
                                    <ArrowLeft className="me-1.5 size-4 rtl:rotate-180" />
                                    Previous
                                </Button>

                                <span className="text-xs text-muted-foreground tabular-nums">
                                    {activeIndex + 1} of {chapters.length}
                                </span>

                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={
                                        activeIndex === chapters.length - 1
                                    }
                                    onClick={() =>
                                        setActiveIndex((prev) =>
                                            Math.min(
                                                chapters.length - 1,
                                                prev + 1,
                                            ),
                                        )
                                    }
                                >
                                    Next Chapter
                                    <ArrowRight className="ms-1.5 size-4 rtl:rotate-180" />
                                </Button>
                            </div>
                        </div>
                    </section>
                ) : (
                    <section className="grid gap-5 md:grid-cols-2">
                        {chapters.map((chapter) => {
                            const Icon = chapter.icon;
                            return (
                                <article
                                    key={chapter.id}
                                    className="flex flex-col justify-between rounded-lg border border-border bg-card p-5"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                                    <Icon className="size-4" />
                                                </div>
                                                <div>
                                                    <div className="font-mono text-[11px] font-semibold text-primary">
                                                        {chapter.step}
                                                    </div>
                                                    <h3 className="text-sm font-semibold text-foreground">
                                                        {chapter.title}
                                                    </h3>
                                                </div>
                                            </div>
                                            <span
                                                className={cn(
                                                    'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium',
                                                    badgeTone(chapter.badge),
                                                )}
                                            >
                                                {chapter.badge}
                                            </span>
                                        </div>

                                        <p className="text-xs leading-relaxed text-muted-foreground">
                                            {chapter.summary}
                                        </p>

                                        <ul className="space-y-1.5 pt-1">
                                            {chapter.highlights.map((h) => (
                                                <li
                                                    key={h}
                                                    className="flex items-start gap-2 text-xs text-foreground"
                                                >
                                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                                                    <span>{h}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </article>
                            );
                        })}
                    </section>
                )}

                {/* Quick Portal Launchers */}
                <section className="rounded-lg border border-border bg-secondary/30 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                <Layers className="size-4 text-primary" />
                                Explore the Live Portals
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Jump directly into any Souknet portal to test
                                the live workflows end-to-end.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button size="sm" asChild>
                                <Link href={dashboard().url}>
                                    <Store className="me-1.5 size-4" />
                                    Merchant Dashboard
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={agentAuth().url}>
                                    <PhoneCall className="me-1.5 size-4" />
                                    Agent Portal
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={customerAuth().url}>
                                    <ShoppingBag className="me-1.5 size-4" />
                                    Customer Portal
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={marketplaceIndex().url}>
                                    <ShoppingCart className="me-1.5 size-4" />
                                    Marketplace
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={directoryIndex().url}>
                                    <Cpu className="me-1.5 size-4" />
                                    Directory
                                </Link>
                            </Button>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
