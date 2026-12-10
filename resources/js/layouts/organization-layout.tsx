import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { OrganizationSidebar } from '@/components/organization-sidebar';
import type { AppLayoutProps } from '@/types';

export default function OrganizationLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <OrganizationSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div className="p-4 md:p-4">{children}</div>
            </AppContent>
        </AppShell>
    );
}
