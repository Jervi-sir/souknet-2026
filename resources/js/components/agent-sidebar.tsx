import { Link, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Headset,
    LayoutGrid,
    LifeBuoy,
    Palette,
    ShieldCheck,
    UserCog,
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import {
    confirmed as agentConfirmationConfirmed,
    workspace as agentConfirmationWorkspace,
} from '@/routes/agent/confirmation';
import {
    resolved as agentFollowupResolved,
    workspace as agentFollowupWorkspace,
} from '@/routes/agent/followup';
import { edit as appearanceEdit } from '@/routes/appearance';
import { edit as profileEdit } from '@/routes/profile';
import { edit as securityEdit } from '@/routes/security';
import type { NavItem } from '@/types';

export function AgentSidebar() {
    const { auth, tenancy } = usePage().props;
    const hasOrg = (tenancy?.organizations?.length ?? 0) > 0;

    const workspaceNavItems: NavItem[] = [
        ...(auth.isConfirmationAgent
            ? [
                  {
                      title: 'Confirmation Queue',
                      href: agentConfirmationWorkspace(),
                      icon: Headset,
                  },
                  {
                      title: 'Confirmed Orders',
                      href: agentConfirmationConfirmed(),
                      icon: CheckCircle2,
                  },
              ]
            : []),
        ...(auth.isFollowupAgent
            ? [
                  {
                      title: 'Follow-Up Cases',
                      href: agentFollowupWorkspace(),
                      icon: LifeBuoy,
                  },
                  {
                      title: 'Resolved Cases',
                      href: agentFollowupResolved(),
                      icon: CheckCircle2,
                  },
              ]
            : []),
    ];

    const accountNavItems: NavItem[] = [
        {
            title: 'Profile Settings',
            href: profileEdit(),
            icon: UserCog,
        },
        {
            title: 'Security & 2FA',
            href: securityEdit(),
            icon: ShieldCheck,
        },
        ...(hasOrg && auth.isPlatformStaff
            ? [
                {
                    title: 'Merchant Dashboard',
                    href: dashboard(),
                    icon: LayoutGrid,
                },
            ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={agentConfirmationWorkspace()} prefetch>
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <Headset className="size-4" />
                                </div>
                                <div className="grid flex-1 text-start text-sm leading-tight">
                                    <span className="truncate font-semibold">
                                        Agent Portal
                                    </span>
                                    <span className="truncate text-xs text-muted-foreground">
                                        Confirmateur Workspace
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-3">
                <NavMain label="Workspace" items={workspaceNavItems} />
                <NavMain label="Account & Profile" items={accountNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <div className="flex items-center justify-end px-2 py-1 group-data-[collapsible=icon]:hidden">
                    <LanguageSwitcher />
                </div>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
