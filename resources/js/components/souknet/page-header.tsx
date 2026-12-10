import type { ReactNode } from 'react';
import { SettingsHeader } from '@/components/souknet/settings-header';
import { cn } from '@/lib/utils';

type PageHeaderProps = {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    className?: string;
};

export function PageHeader({
    title,
    description,
    actions,
    className,
}: PageHeaderProps) {
    return (
        <SettingsHeader
            title={title}
            description={description}
            aside={actions}
            bordered={false}
            className={cn('rounded border border-border bg-card', className)}
        />
    );
}
