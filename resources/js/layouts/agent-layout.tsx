import { useEffect } from 'react';
import { AgentSidebar } from '@/components/agent-sidebar';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { rememberEcosystem } from '@/layouts/ecosystem-layout';
import type { AppLayoutProps } from '@/types';

export default function AgentLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    useEffect(() => {
        rememberEcosystem('agent');
    }, []);

    return (
        <AppShell variant="sidebar">
            <AgentSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                <div className="p-4 md:p-4">{children}</div>
            </AppContent>
        </AppShell>
    );
}
