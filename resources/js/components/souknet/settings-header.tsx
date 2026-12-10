import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SettingsHeaderProps = {
    title?: ReactNode;
    description?: ReactNode;
    backHref?: string;
    backLabel?: string;
    leading?: ReactNode;
    aside?: ReactNode;
    bordered?: boolean;
    className?: string;
};

/**
 * Reusable card/page header with optional return button, title, subtitle, and right-aligned slot.
 */
export function SettingsHeader({
    title,
    description,
    backHref,
    backLabel = 'Go back',
    leading,
    aside,
    bordered = true,
    className,
}: SettingsHeaderProps) {
    if (!title && !description && !backHref && !leading && !aside) {
        return null;
    }

    const leadingContent =
        leading ??
        (backHref ? (
            <Button
                asChild
                variant="outline"
                size="icon"
                aria-label={backLabel}
            >
                <Link href={backHref}>
                    <ArrowLeft className="size-4 rtl:rotate-180" />
                </Link>
            </Button>
        ) : null);

    return (
        <div
            className={cn(
                'flex flex-wrap items-start justify-between gap-4 px-6 py-5',
                bordered && 'border-b border-border',
                className,
            )}
        >
            <div className="flex items-center gap-3">
                {leadingContent && (
                    <div className="shrink-0">{leadingContent}</div>
                )}
                <div>
                    {title && (
                        <h1 className="text-xl font-semibold tracking-tight text-foreground">
                            {title}
                        </h1>
                    )}
                    {description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {aside && <div className="shrink-0">{aside}</div>}
        </div>
    );
}
