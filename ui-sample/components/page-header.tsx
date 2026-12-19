import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PageHeaderProps = {
    title: ReactNode;
    description?: ReactNode;
    /** Pass onBack (e.g. TanStack router.history.back() or navigate) for a leading back button. */
    onBack?: () => void;
    backLabel?: string;
    actions?: ReactNode;
    className?: string;
};

export function PageHeader({
    title,
    description,
    onBack,
    backLabel = 'Back',
    actions,
    className,
}: PageHeaderProps) {
    return (
        <header
            className={cn(
                'flex flex-wrap items-center justify-between gap-4 rounded border border-border bg-card px-5 py-4',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-3">
                {onBack && (
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={onBack}
                        aria-label={backLabel}
                        className="shrink-0"
                    >
                        <ArrowLeft className="size-4 rtl:rotate-180" />
                    </Button>
                )}
                <div className="min-w-0 space-y-0.5">
                    <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </header>
    );
}
