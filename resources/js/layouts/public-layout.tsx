import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/souknet/language-switcher';
import { Button } from '@/components/ui/button';
import { dashboard, home, login } from '@/routes';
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
    const { auth } = usePage().props;

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                    <div className="flex items-center gap-6">
                        <Link
                            href={brandHref ?? home().url}
                            className="text-base font-semibold tracking-tight text-foreground"
                        >
                            {brandTitle}
                        </Link>
                        <nav className="hidden items-center gap-4 text-sm text-muted-foreground sm:flex">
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
                        </nav>
                    </div>
                    <div className="flex items-center gap-2">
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

            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
                {children}
            </main>

            <footer className="border-t border-border bg-secondary/30 py-6">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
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
