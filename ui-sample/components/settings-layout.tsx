import { ArrowLeft } from 'lucide-react';
import type { FormEventHandler, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SettingsHeaderProps = {
    title?: ReactNode;
    description?: ReactNode;
    onBack?: () => void;
    backLabel?: string;
    leading?: ReactNode;
    aside?: ReactNode;
    className?: string;
};

export function SettingsHeader({
    title,
    description,
    onBack,
    backLabel = 'Back',
    leading,
    aside,
    className,
}: SettingsHeaderProps) {
    if (!title && !description && !aside && !leading && !onBack) {
        return null;
    }

    const leadingContent =
        leading ??
        (onBack ? (
            <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onBack}
                aria-label={backLabel}
            >
                <ArrowLeft className="size-4 rtl:rotate-180" />
            </Button>
        ) : null);

    return (
        <header
            className={cn(
                'flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-3">
                {leadingContent && (
                    <div className="shrink-0">{leadingContent}</div>
                )}
                <div className="min-w-0 space-y-1">
                    {title && (
                        <h1 className="text-lg font-semibold tracking-tight text-foreground">
                            {title}
                        </h1>
                    )}
                    {description && (
                        <p className="text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {aside && <div className="shrink-0">{aside}</div>}
        </header>
    );
}

type SettingsCardProps = {
    title?: ReactNode;
    description?: ReactNode;
    onBack?: () => void;
    backLabel?: string;
    headerLeading?: ReactNode;
    headerAside?: ReactNode;
    footer?: ReactNode;
    onSubmit?: FormEventHandler<HTMLFormElement>;
    className?: string;
    children: ReactNode;
};

export function SettingsCard({
    title,
    description,
    onBack,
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
                onBack={onBack}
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
 * Two-column settings row: left column (1/4) for title & description, right column (3/4) for controls.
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
                {aside && <div className="pt-2">{aside}</div>}
            </div>

            <div className="min-w-0 md:col-span-3">{children}</div>
        </section>
    );
}
