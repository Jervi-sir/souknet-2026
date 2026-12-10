import { usePage } from '@inertiajs/react';
import { Building2, Settings, Store, Users } from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import { OrganizationSwitcher } from '@/components/souknet/organization-switcher';
import { WorkspaceModeSwitch } from '@/components/souknet/workspace-mode-switch';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { edit as businessProfileEdit } from '@/routes/dashboard/business-profile';
import { index as storesIndex } from '@/routes/dashboard/stores';
import { index as membersIndex } from '@/routes/organizations/members';
import { edit as settingsEdit } from '@/routes/organizations/settings';
import type { NavItem } from '@/types';

export function OrganizationSidebar() {
    const { tenancy } = usePage().props;
    const hasOrg = tenancy.currentOrganization !== null;

    const orgSettingsNavItems: NavItem[] = hasOrg
        ? [
              {
                  title: 'Organization Settings',
                  href: settingsEdit(),
                  icon: Settings,
              },
              {
                  title: 'Members',
                  href: membersIndex(),
                  icon: Users,
              },
              {
                  title: 'Business Profile',
                  href: businessProfileEdit(),
                  icon: Building2,
              },
              {
                  title: 'Stores',
                  href: storesIndex(),
                  icon: Store,
              },
          ]
        : [];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <OrganizationSwitcher />
                    </SidebarMenuItem>
                    {hasOrg && (
                        <SidebarMenuItem className="mt-1 group-data-[collapsible=icon]:hidden">
                            <WorkspaceModeSwitch mode="organization" />
                        </SidebarMenuItem>
                    )}
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-3">
                {orgSettingsNavItems.length > 0 && (
                    <NavMain label="Organization" items={orgSettingsNavItems} />
                )}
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
