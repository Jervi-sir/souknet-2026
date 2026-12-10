import { Link } from '@inertiajs/react';
import {
    Palette,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Store,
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
import { edit as appearanceEdit } from '@/routes/appearance';
import { dashboard as customerDashboard } from '@/routes/customer';
import { index as directoryIndex } from '@/routes/directory';
import { index as marketplaceIndex } from '@/routes/marketplace';
import { edit as profileEdit } from '@/routes/profile';
import { edit as securityEdit } from '@/routes/security';
import type { NavItem } from '@/types';

export function CustomerSidebar() {
    const shoppingNavItems: NavItem[] = [
        {
            title: 'My Orders',
            href: customerDashboard(),
            icon: ShoppingBag,
        },
        {
            title: 'Marketplace',
            href: marketplaceIndex(),
            icon: ShoppingCart,
        },
        {
            title: 'Business Directory',
            href: directoryIndex(),
            icon: Store,
        },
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
        {
            title: 'Appearance',
            href: appearanceEdit(),
            icon: Palette,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={customerDashboard()} prefetch>
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <ShoppingBag className="size-4" />
                                </div>
                                <div className="grid flex-1 text-start text-sm leading-tight">
                                    <span className="truncate font-semibold">
                                        Customer Portal
                                    </span>
                                    <span className="truncate text-xs text-muted-foreground">
                                        Orders & Shopping
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-3">
                <NavMain label="Shopping" items={shoppingNavItems} />
                <NavMain label="Account" items={accountNavItems} />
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
