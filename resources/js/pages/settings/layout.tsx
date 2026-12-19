import { Link } from '@inertiajs/react';
import { Palette, User } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { useCurrentUrl } from '@/hooks/use-current-url';
import EcosystemLayout from '@/layouts/ecosystem-layout';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import type { BreadcrumbItem, NavItem } from '@/types';

const settingsTabs: NavItem[] = [
    {
        title: 'Profile',
        href: editProfile(),
        icon: User,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: Palette,
    },
];

type SettingsLayoutProps = PropsWithChildren<{
    breadcrumbs?: BreadcrumbItem[];
}>;

export default function SettingsLayout({
    children,
    breadcrumbs = [],
}: SettingsLayoutProps) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <EcosystemLayout breadcrumbs={breadcrumbs}>
            <div className="w-full space-y-6">
                <Heading
                    title="Settings"
                    description="Manage your profile, security, and appearance preferences"
                />

                <nav
                    aria-label="Settings"
                    className="flex flex-wrap gap-1 border-b border-border"
                >
                    {settingsTabs.map((item) => {
                        const active = isCurrentOrParentUrl(item.href);

                        return (
                            <Link
                                key={toUrl(item.href)}
                                href={item.href}
                                className={cn(
                                    '-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                                    active
                                        ? 'border-primary text-foreground'
                                        : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                                )}
                            >
                                {item.icon && <item.icon className="size-4" />}
                                {item.title}
                            </Link>
                        );
                    })}
                </nav>

                <section className="max-w-2xl space-y-10">{children}</section>
            </div>
        </EcosystemLayout>
    );
}
