import { usePage } from '@inertiajs/react';
import AgentLayout from '@/layouts/agent-layout';
import AppLayout from '@/layouts/app-layout';
import CustomerLayout from '@/layouts/customer-layout';
import OrganizationLayout from '@/layouts/organization-layout';
import type { AppLayoutProps } from '@/types';

export const ECOSYSTEM_STORAGE_KEY = 'souknet:last_ecosystem';

export type EcosystemKind = 'merchant' | 'organization' | 'agent' | 'customer';

export function rememberEcosystem(kind: EcosystemKind): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.sessionStorage.setItem(ECOSYSTEM_STORAGE_KEY, kind);
    } catch {
        // Ignore storage errors in restricted browser contexts.
    }
}

function readRememberedEcosystem(): EcosystemKind | null {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const value = window.sessionStorage.getItem(ECOSYSTEM_STORAGE_KEY);
        if (
            value === 'merchant' ||
            value === 'organization' ||
            value === 'agent' ||
            value === 'customer'
        ) {
            return value;
        }
    } catch {
        // Ignore storage errors in restricted browser contexts.
    }

    return null;
}

export default function EcosystemLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    const { auth, tenancy } = usePage().props;

    if (auth?.isCustomerOnly) {
        return (
            <CustomerLayout breadcrumbs={breadcrumbs}>
                {children}
            </CustomerLayout>
        );
    }

    const isAgent = Boolean(auth?.isConfirmationAgent || auth?.isFollowupAgent);
    const hasOrganizations = (tenancy?.organizations?.length ?? 0) > 0;
    const remembered = readRememberedEcosystem();

    if (remembered === 'customer') {
        return (
            <CustomerLayout breadcrumbs={breadcrumbs}>
                {children}
            </CustomerLayout>
        );
    }

    if (remembered === 'agent' && isAgent) {
        return <AgentLayout breadcrumbs={breadcrumbs}>{children}</AgentLayout>;
    }

    if (remembered === 'organization' && hasOrganizations) {
        return (
            <OrganizationLayout breadcrumbs={breadcrumbs}>
                {children}
            </OrganizationLayout>
        );
    }

    if (remembered === null && isAgent && !hasOrganizations) {
        return <AgentLayout breadcrumbs={breadcrumbs}>{children}</AgentLayout>;
    }

    return <AppLayout breadcrumbs={breadcrumbs}>{children}</AppLayout>;
}
