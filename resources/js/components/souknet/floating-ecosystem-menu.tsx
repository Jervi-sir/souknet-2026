import type { Page } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import {
    BadgeCheck,
    Compass,
    FileText,
    Headset,
    LayoutGrid,
    LifeBuoy,
    Shield,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Store,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard, login, presentation } from '@/routes';
import { overview as adminOverview } from '@/routes/admin';
import { index as adminAuditLogs } from '@/routes/admin/audit-logs';
import { index as adminBusinesses } from '@/routes/admin/businesses';
import { index as adminSharedAgents } from '@/routes/admin/shared-agents';
import { auth as agentAuth } from '@/routes/agent';
import { workspace as agentConfirmationWorkspace } from '@/routes/agent/confirmation';
import { workspace as agentFollowupWorkspace } from '@/routes/agent/followup';
import {
    auth as customerAuth,
    dashboard as customerDashboard,
} from '@/routes/customer';
import { index as directoryIndex } from '@/routes/directory';
import { index as marketplaceIndex } from '@/routes/marketplace';
import type { NavItem } from '@/types';

type FloatingEcosystemMenuProps = {
    initialPage?: Page;
};

export function FloatingEcosystemMenu({
    initialPage,
}: FloatingEcosystemMenuProps) {
    const [page, setPage] = useState<Page | undefined>(initialPage);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (page === undefined) {
            const el = document.getElementById('app');
            const raw = el?.dataset?.page;
            if (raw) {
                try {
                    setPage(JSON.parse(raw) as Page);
                } catch {
                    // Ignore parse failure
                }
            }
        }

        const removeListener = router.on('navigate', (event) => {
            setPage(event.detail.page);
            setOpen(false);
        });

        return () => {
            removeListener();
        };
    }, [page]);

    const props = (page?.props ?? {}) as {
        auth?: {
            user?: unknown;
            isPlatformStaff?: boolean;
            isConfirmationAgent?: boolean;
            isFollowupAgent?: boolean;
        };
        tenancy?: {
            organizations?: Array<unknown>;
        };
    };

    const isAuthenticated = Boolean(props.auth?.user);
    const hasOrg = (props.tenancy?.organizations?.length ?? 0) > 0;
    const currentUrl = page?.url ?? '';

    const items: NavItem[] = [
        ...(isAuthenticated
            ? [
                  {
                      title: 'My Orders (Customer)',
                      href: customerDashboard(),
                      icon: ShoppingBag,
                  },
              ]
            : []),
        ...(isAuthenticated && hasOrg
            ? [
                  {
                      title: 'Merchant Dashboard',
                      href: dashboard(),
                      icon: LayoutGrid,
                  },
              ]
            : []),
        {
            title: 'Public Directory',
            href: directoryIndex(),
            icon: Store,
        },
        {
            title: 'Marketplace',
            href: marketplaceIndex(),
            icon: ShoppingCart,
        },
        {
            title: 'Platform Walkthrough',
            href: presentation(),
            icon: Sparkles,
        },
        ...(!isAuthenticated
            ? [
                  {
                      title: 'Customer Login',
                      href: customerAuth(),
                      icon: ShoppingBag,
                  },
                  {
                      title: 'Agent Portal (Login)',
                      href: agentAuth(),
                      icon: Headset,
                  },
                  {
                      title: 'Admin / Merchant Login',
                      href: login(),
                      icon: Shield,
                  },
              ]
            : []),
        ...(isAuthenticated && props.auth?.isConfirmationAgent
            ? [
                  {
                      title: 'Confirmation Agent',
                      href: agentConfirmationWorkspace(),
                      icon: Headset,
                  },
              ]
            : []),
        ...(isAuthenticated && props.auth?.isFollowupAgent
            ? [
                  {
                      title: 'Follow-Up Agent',
                      href: agentFollowupWorkspace(),
                      icon: LifeBuoy,
                  },
              ]
            : []),
        ...(isAuthenticated && props.auth?.isPlatformStaff
            ? [
                  {
                      title: 'Admin Overview',
                      href: adminOverview(),
                      icon: Shield,
                  },
                  {
                      title: 'Business Moderation',
                      href: adminBusinesses(),
                      icon: BadgeCheck,
                  },
                  {
                      title: 'Shared Agents',
                      href: adminSharedAgents(),
                      icon: Users,
                  },
                  {
                      title: 'Audit Logs',
                      href: adminAuditLogs(),
                      icon: FileText,
                  },
              ]
            : []),
    ];

    return (
        <div className="fixed end-5 bottom-5 z-40 flex flex-col items-end gap-2">
            {open && (
                <div className="w-60 overflow-hidden rounded-xl border border-border bg-popover/95 p-1.5 text-popover-foreground shadow-lg backdrop-blur-md">
                    <div className="flex items-center justify-between px-2.5 py-1.5">
                        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                            Ecosystem
                        </span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                            aria-label="Close ecosystem menu"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>
                    <nav className="space-y-0.5">
                        {items.map((item) => {
                            const Icon = item.icon;
                            const hrefUrl =
                                typeof item.href === 'string'
                                    ? item.href
                                    : item.href.url;
                            const isActive =
                                hrefUrl !== '/' &&
                                currentUrl.startsWith(hrefUrl);

                            return (
                                <button
                                    key={item.title}
                                    type="button"
                                    onClick={() => {
                                        setOpen(false);
                                        router.visit(hrefUrl);
                                    }}
                                    className={cn(
                                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs font-medium transition-colors',
                                        isActive
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-foreground hover:bg-accent hover:text-accent-foreground',
                                    )}
                                >
                                    {Icon && (
                                        <Icon className="size-4 shrink-0" />
                                    )}
                                    <span className="truncate">
                                        {item.title}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>
            )}

            <Button
                type="button"
                size="sm"
                variant={open ? 'default' : 'outline'}
                onClick={() => setOpen((prev) => !prev)}
                className="h-10 rounded-full border-border/80 bg-background/95 px-4 shadow-md backdrop-blur-md hover:bg-accent"
            >
                <Compass className="me-2 size-4" />
                <span>Ecosystem</span>
            </Button>
        </div>
    );
}
