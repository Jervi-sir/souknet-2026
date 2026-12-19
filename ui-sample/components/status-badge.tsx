import { cn } from '@/lib/utils';

export type StatusTone =
    | 'neutral'
    | 'success'
    | 'warning'
    | 'destructive'
    | 'info';

const toneClasses: Record<StatusTone, string> = {
    neutral: 'border-border bg-secondary text-foreground',
    success: 'border-success/30 bg-success/10 text-success',
    warning: 'border-warning/30 bg-warning/10 text-warning',
    destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
    info: 'border-info/30 bg-info/10 text-info',
};

const dotClasses: Record<StatusTone, string> = {
    neutral: 'bg-muted-foreground',
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    info: 'bg-info',
};

type StatusBadgeProps = {
    label: string;
    tone?: StatusTone;
    className?: string;
};

export function StatusBadge({
    label,
    tone = 'neutral',
    className,
}: StatusBadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-0.5 text-xs font-medium',
                toneClasses[tone],
                className,
            )}
        >
            <span
                className={cn('size-1.5 rounded-full', dotClasses[tone])}
                aria-hidden="true"
            />
            <span>{label}</span>
        </span>
    );
}
