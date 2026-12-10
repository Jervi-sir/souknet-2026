import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { CustomerSidebar } from '@/components/customer-sidebar';
import type { AppLayoutProps } from '@/types';

export default function CustomerLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <CustomerSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div className="p-4 md:p-4">{children}</div>
            </AppContent>
        </AppShell>
    );
}
