import type { FormEventHandler, ReactNode } from 'react';
import { SettingsHeader } from '@/components/souknet/settings-header';
import { cn } from '@/lib/utils';

export { SettingsHeader };

type SettingsCardProps = {
    title?: ReactNode;
    description?: ReactNode;
    backHref?: string;
    backLabel?: string;
    headerLeading?: ReactNode;
    headerAside?: ReactNode;
    footer?: ReactNode;
    onSubmit?: FormEventHandler<HTMLFormElement>;
    className?: string;
    children: ReactNode;
};

/**
 * Reusable container for two-column settings pages with optional header and footer.
 */
export function SettingsCard({
    title,
    description,
    backHref,
    backLabel,
    headerLeading,
    headerAside,
    footer,
    onSubmit,
    className,
    children,
}: SettingsCardProps) {
    const content = (
        <>
            <SettingsHeader
                title={title}
                description={description}
                backHref={backHref}
                backLabel={backLabel}
                leading={headerLeading}
                aside={headerAside}
            />

            <div className="divide-y divide-border">{children}</div>

            {footer && (
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-6 py-4">
                    {footer}
                </div>
            )}
        </>
    );

    const cardClassName = cn(
        'mx-auto w-full rounded border border-border bg-card',
        className,
    );

    if (onSubmit) {
        return (
            <form onSubmit={onSubmit} className={cardClassName}>
                {content}
            </form>
        );
    }

    return <div className={cardClassName}>{content}</div>;
}

type SettingsSectionProps = {
    title?: ReactNode;
    description?: ReactNode;
    aside?: ReactNode;
    className?: string;
    children: ReactNode;
};

/**
 * Two-column settings row: fillable left column (title/description/aside) + right component slot.
 */
export function SettingsSection({
    title,
    description,
    aside,
    className,
    children,
}: SettingsSectionProps) {
    return (
        <section
            className={cn(
                'grid gap-6 px-6 py-6 md:grid-cols-4 md:gap-8',
                className,
            )}
        >
            <div className="space-y-1.5">
                {title && (
                    <h2 className="text-sm font-semibold text-foreground">
                        {title}
                    </h2>
                )}
                {description && (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {description}
                    </p>
                )}
                {aside}
            </div>

            <div className="md:col-span-3">{children}</div>
        </section>
    );
}
