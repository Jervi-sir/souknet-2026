import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
};

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded border border-dashed border-border bg-card px-6 py-12 text-center',
                className,
            )}
        >
            <div className="flex size-10 items-center justify-center rounded border border-border bg-secondary text-muted-foreground">
                <Icon className="size-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-foreground">
                {title}
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                {description}
            </p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
