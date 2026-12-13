import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import { ThemeToggle } from '@/components/souknet/theme-toggle';
import { Button } from '@/components/ui/button';
import CustomerLayout from '@/layouts/customer-layout';
import { dashboard, home, login, presentation } from '@/routes';
import { dashboard as customerDashboard } from '@/routes/customer';
import { index as directoryIndex } from '@/routes/directory';
import { index as marketplaceIndex } from '@/routes/marketplace';

type PublicLayoutProps = {
    children: ReactNode;
    brandTitle?: string;
    brandHref?: string;
};

export function PublicLayout({
    children,
    brandTitle = 'Souknet',
    brandHref,
}: PublicLayoutProps) {
    const { props, url } = usePage();
    const { auth } = props;
    const isDirectoryActive = url.startsWith(directoryIndex().url);
    const isMarketplaceActive = url.startsWith(marketplaceIndex().url);
    const isPresentationActive = url.startsWith(presentation().url);

    if (auth?.isCustomerOnly) {
        const breadcrumbs = [
            { title: 'Customer Portal', href: customerDashboard() },
            ...(isMarketplaceActive
                ? [{ title: 'Marketplace', href: marketplaceIndex() }]
                : isDirectoryActive
                  ? [{ title: 'Business Directory', href: directoryIndex() }]
                  : []),
        ];

        return (
            <CustomerLayout breadcrumbs={breadcrumbs}>
                {children}
            </CustomerLayout>
        );
    }

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
                    <div className="flex items-center gap-6">
                        <Link
                            href={brandHref ?? home().url}
                            className="text-base font-semibold tracking-tight text-foreground"
                        >
                            {brandTitle}
                        </Link>
                        <nav className="hidden items-center gap-2 text-sm sm:flex">
                            <Link
                                href={directoryIndex().url}
                                aria-current={
                                    isDirectoryActive ? 'page' : undefined
                                }
                                className={`rounded px-2.5 py-1 transition-colors ${
                                    isDirectoryActive
                                        ? 'bg-accent font-medium text-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Business Directory
                            </Link>
                            <Link
                                href={marketplaceIndex().url}
                                aria-current={
                                    isMarketplaceActive ? 'page' : undefined
                                }
                                className={`rounded px-2.5 py-1 transition-colors ${
                                    isMarketplaceActive
                                        ? 'bg-accent font-medium text-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Marketplace
                            </Link>
                            <Link
                                href={presentation().url}
                                aria-current={
                                    isPresentationActive ? 'page' : undefined
                                }
                                className={`rounded px-2.5 py-1 transition-colors ${
                                    isPresentationActive
                                        ? 'bg-accent font-medium text-foreground'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                Presentation
                            </Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        <LanguageSwitcher />
                        {auth.user ? (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={dashboard().url}>Dashboard</Link>
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={login().url}>Sign In</Link>
                            </Button>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
                {children}
            </main>

            <footer className="border-t border-border bg-secondary/30 py-6">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
                    <span>Souknet Business & Commerce Ecosystem</span>
                    <div className="flex items-center gap-4">
                        <Link
                            href={directoryIndex().url}
                            className="hover:text-foreground"
                        >
                            Business Directory
                        </Link>
                        <Link
                            href={marketplaceIndex().url}
                            className="hover:text-foreground"
                        >
                            Marketplace
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
