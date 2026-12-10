import type { Page } from '@inertiajs/core';
import { createInertiaApp } from '@inertiajs/react';
import type { ReactElement } from 'react';
import { DevPageBadge } from '@/components/souknet/dev-page-badge';
import { FloatingEcosystemMenu } from '@/components/souknet/floating-ecosystem-menu';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AgentLayout from '@/layouts/agent-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import CustomerLayout from '@/layouts/customer-layout';
import OrganizationLayout from '@/layouts/organization-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

const isOrganizationPage = (name: string): boolean =>
    name.startsWith('dashboard/organizations/') ||
    name.startsWith('dashboard/business-profile/') ||
    name === 'dashboard/stores/index';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            case name === 'agent/auth':
            case name === 'customer/auth':
                return AuthLayout;
            case name.startsWith('agent/'):
                return AgentLayout;
            case name.startsWith('customer/'):
                return CustomerLayout;
            case isOrganizationPage(name):
                return OrganizationLayout;
            case name.startsWith('dashboard'):
                return AppLayout;
            default:
                return null;
        }
    },
    strictMode: true,
    withApp(app) {
        const initialPage = (app as ReactElement<{ initialPage?: Page }>).props
            ?.initialPage;

        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <FloatingEcosystemMenu initialPage={initialPage} />
                <DevPageBadge initialPage={initialPage} />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
