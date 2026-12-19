import { useEffect } from 'react';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { rememberEcosystem } from '@/layouts/ecosystem-layout';
import type { BreadcrumbItem } from '@/types';

export default function AppLayout({
    breadcrumbs = [],
    children,
}: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    useEffect(() => {
        rememberEcosystem('merchant');
    }, []);

    return (
        <AppLayoutTemplate breadcrumbs={breadcrumbs}>
            <div className="p-4 md:p-4">{children}</div>
        </AppLayoutTemplate>
    );
}
