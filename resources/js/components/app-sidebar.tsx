import { usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Boxes,
    Building2,
    CreditCard,
    Headset,
    LayoutGrid,
    LifeBuoy,
    Megaphone,
    Package,
    PhoneCall,
    Shield,
    ShoppingBag,
    ShoppingCart,
    Store,
    Truck,
    UserRound,
    Users,
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import { OrganizationSwitcher } from '@/components/souknet/organization-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { overview as adminOverview } from '@/routes/admin';
import { workspace as agentConfirmationWorkspace } from '@/routes/agent/confirmation';
import { workspace as agentFollowupWorkspace } from '@/routes/agent/followup';
import { index as directoryIndex } from '@/routes/directory';
import { index as billingIndex } from '@/routes/dashboard/billing';
import { edit as businessProfileEdit } from '@/routes/dashboard/business-profile';
import { index as confirmationIndex } from '@/routes/dashboard/confirmation';
import { index as customersIndex } from '@/routes/dashboard/customers';
import { index as deliveryIndex } from '@/routes/dashboard/delivery';
import { index as financeIndex } from '@/routes/dashboard/finance';
import { index as followupIndex } from '@/routes/dashboard/followup';
import { index as inventoryIndex } from '@/routes/dashboard/inventory';
import { index as landingPagesIndex } from '@/routes/dashboard/landing-pages';
import { index as ordersIndex } from '@/routes/dashboard/orders';
import { index as productsIndex } from '@/routes/dashboard/products';
import { index as storesIndex } from '@/routes/dashboard/stores';
import { index as marketplaceIndex } from '@/routes/marketplace';
import { index as membersIndex } from '@/routes/organizations/members';
import { edit as settingsEdit } from '@/routes/organizations/settings';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { auth, tenancy } = usePage().props;
    const hasOrg = tenancy.currentOrganization !== null;

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: dashboard(),
            icon: LayoutGrid,
        },
        ...(hasOrg
            ? [
                  {
                      title: 'Orders',
                      href: ordersIndex(),
                      icon: ShoppingBag,
                  },
                  {
                      title: 'Confirmation',
                      href: confirmationIndex(),
                      icon: PhoneCall,
                  },
                  {
                      title: 'Delivery',
                      href: deliveryIndex(),
                      icon: Truck,
                  },
                  {
                      title: 'Follow-Up',
                      href: followupIndex(),
                      icon: AlertTriangle,
                  },
                  {
                      title: 'Finance',
                      href: financeIndex(),
                      icon: Banknote,
                  },
                  {
                      title: 'Billing',
                      href: billingIndex(),
                      icon: CreditCard,
                  },
                  {
                      title: 'Products',
                      href: productsIndex(),
                      icon: Package,
                  },
                  {
                      title: 'Inventory',
                      href: inventoryIndex(),
                      icon: Boxes,
                  },
                  {
                      title: 'Customers',
                      href: customersIndex(),
                      icon: UserRound,
                  },
                  {
                      title: 'Stores',
                      href: storesIndex(),
                      icon: Store,
                  },
                  {
                      title: 'Landing Pages',
                      href: landingPagesIndex(),
                      icon: Megaphone,
                  },
                  {
                      title: 'Business Profile',
                      href: businessProfileEdit(),
                      icon: Building2,
                  },
                  {
                      title: 'Team Members',
                      href: membersIndex(),
                      icon: Users,
                  },
                  {
                      title: 'Organization',
                      href: settingsEdit(),
                      icon: Building2,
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
            title: 'Confirmation Agent',
            href: agentConfirmationWorkspace(),
            icon: Headset,
        },
        {
            title: 'Follow-Up Agent',
            href: agentFollowupWorkspace(),
            icon: LifeBuoy,
        },
        ...(auth.isPlatformStaff
            ? [
                  {
                      title: 'Platform Admin',
                      href: adminOverview(),
                      icon: Shield,
                  },
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <OrganizationSwitcher />
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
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
