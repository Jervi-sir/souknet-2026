import { usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Boxes,
    CreditCard,
    Globe,
    LayoutGrid,
    Megaphone,
    Package,
    Palette,
    PhoneCall,
    Plug,
    Plus,
    Settings,
    ShoppingBag,
    Truck,
    UserRound,
} from 'lucide-react';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import { OrganizationSwitcher } from '@/components/souknet/organization-switcher';
import { StoreSwitcher } from '@/components/souknet/store-switcher';
import { WorkspaceModeSwitch } from '@/components/souknet/workspace-mode-switch';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as billingIndex } from '@/routes/dashboard/billing';
import { index as confirmationIndex } from '@/routes/dashboard/confirmation';
import { index as customersIndex } from '@/routes/dashboard/customers';
import { index as deliveryIndex } from '@/routes/dashboard/delivery';
import { index as financeIndex } from '@/routes/dashboard/finance';
import { index as followupIndex } from '@/routes/dashboard/followup';
import { index as integrationsIndex } from '@/routes/dashboard/integrations';
import { index as inventoryIndex } from '@/routes/dashboard/inventory';
import { index as landingPagesIndex } from '@/routes/dashboard/landing-pages';
import { index as ordersIndex } from '@/routes/dashboard/orders';
import { index as productsIndex } from '@/routes/dashboard/products';
import { index as storefrontBuilderIndex } from '@/routes/dashboard/storefront-builder';
import {
    create as storesCreate,
    settings as storeSettings,
} from '@/routes/dashboard/stores';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { tenancy } = usePage().props;
    const hasOrg = tenancy.currentOrganization !== null;
    const currentStore = tenancy.currentStore;

    const storeNavItems: NavItem[] = [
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
                      title: 'Landing Pages',
                      href: landingPagesIndex(),
                      icon: Megaphone,
                  },
                  {
                      title: 'Integrations',
                      href: integrationsIndex(),
                      icon: Plug,
                  },
                  {
                      title: 'Storefront Builder',
                      href: storefrontBuilderIndex(),
                      icon: Palette,
                  },
                  ...(currentStore
                      ? [
                            {
                                title: 'Directory Listing',
                                href: `/dashboard/stores/${currentStore.ulid}/directory`,
                                icon: Globe,
                            },
                            {
                                title: 'Store Settings',
                                href: storeSettings(currentStore.ulid),
                                icon: Settings,
                            },
                        ]
                      : []),
              ]
            : []),
    ];

    const catalogAndFinanceItems: NavItem[] = hasOrg
        ? [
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
                  title: 'Finance',
                  href: financeIndex(),
                  icon: Banknote,
              },
              {
                  title: 'Billing',
                  href: billingIndex(),
                  icon: CreditCard,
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
                            <WorkspaceModeSwitch mode="store" />
                        </SidebarMenuItem>
                    )}

                    {hasOrg && (
                        <SidebarMenuItem className="mt-1">
                            <StoreSwitcher />
                        </SidebarMenuItem>
                    )}
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-3">
                {currentStore ? (
                    <>
                        <NavMain
                            label={`Store · ${currentStore.name}`}
                            items={storeNavItems}
                        />
                        {catalogAndFinanceItems.length > 0 && (
                            <NavMain
                                label="Catalog & Finance"
                                items={catalogAndFinanceItems}
                            />
                        )}
                    </>
                ) : (
                    hasOrg && (
                        <NavMain
                            label="Store"
                            items={[
                                {
                                    title: 'Add New Store',
                                    href: storesCreate(),
                                    icon: Plus,
                                },
                            ]}
                        />
                    )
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
