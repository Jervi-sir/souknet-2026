import type { LucideIcon } from 'lucide-react';
import { Compass, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type EcosystemLink = {
    title: string;
    to: string;
    icon: LucideIcon;
};

type FloatingEcosystemMenuProps = {
    items: EcosystemLink[];
    currentPath: string;
    /** Wire to TanStack Router: (to) => navigate({ to }) */
    onNavigate: (to: string) => void;
    label?: string;
};

export function FloatingEcosystemMenu({
    items,
    currentPath,
    onNavigate,
    label = 'Ecosystem',
}: FloatingEcosystemMenuProps) {
    const [open, setOpen] = useState(false);

    return (
        <div className="fixed end-5 bottom-5 z-40 flex flex-col items-end gap-2">
            {open && (
                <div className="w-60 overflow-hidden rounded-xl border border-border bg-popover/95 p-1.5 text-popover-foreground shadow-lg backdrop-blur-md">
                    <div className="flex items-center justify-between px-2.5 py-1.5">
                        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                            {label}
                        </span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                            aria-label="Close menu"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>
                    <nav className="space-y-0.5">
                        {items.map((item) => {
                            const Icon = item.icon;
                            const isActive =
                                item.to !== '/' &&
                                currentPath.startsWith(item.to);

                            return (
                                <button
                                    key={item.title}
                                    type="button"
                                    onClick={() => {
                                        setOpen(false);
                                        onNavigate(item.to);
                                    }}
                                    className={cn(
                                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs font-medium transition-colors',
                                        isActive
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-foreground hover:bg-accent hover:text-accent-foreground',
                                    )}
                                >
                                    <Icon className="size-4 shrink-0" />
                                    <span className="truncate">
                                        {item.title}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </div>
            )}

            <Button
                type="button"
                size="sm"
                variant={open ? 'default' : 'outline'}
                onClick={() => setOpen((prev) => !prev)}
                className="h-10 rounded-full border-border/80 bg-background/95 px-4 shadow-md backdrop-blur-md hover:bg-accent"
            >
                <Compass className="me-2 size-4" />
                <span>{label}</span>
            </Button>
        </div>
    );
}
