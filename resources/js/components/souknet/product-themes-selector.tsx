import { Check, Palette } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ProductThemeOption = {
    code: string;
    label: string;
    description: string;
    swatch: string;
};

type ProductThemesSelectorProps = {
    options: ProductThemeOption[];
    selected: string[];
    onChange: (nextSelected: string[]) => void;
    error?: string;
};

export function ProductThemesSelector({
    options,
    selected,
    onChange,
    error,
}: ProductThemesSelectorProps) {
    const toggleTheme = (code: string) => {
        if (selected.includes(code)) {
            if (selected.length === 1) {
                return;
            }
            onChange(selected.filter((item) => item !== code));
        } else {
            onChange([...selected, code]);
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                    <Palette className="size-3.5 text-primary" />
                    Select one or more themes compatible with this product
                </span>
                <span className="font-medium text-foreground tabular-nums">
                    {selected.length} selected
                </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {options.map((theme) => {
                    const isSelected = selected.includes(theme.code);

                    return (
                        <button
                            key={theme.code}
                            type="button"
                            onClick={() => toggleTheme(theme.code)}
                            aria-pressed={isSelected}
                            className={cn(
                                'flex flex-col justify-between rounded border p-3.5 text-start transition-colors',
                                isSelected
                                    ? 'border-primary bg-primary/5'
                                    : 'border-border bg-background hover:border-primary/40',
                            )}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span
                                        className="size-3.5 shrink-0 rounded-full border border-border/60"
                                        style={{
                                            backgroundColor: theme.swatch,
                                        }}
                                        aria-hidden="true"
                                    />
                                    <span className="text-sm font-medium text-foreground">
                                        {theme.label}
                                    </span>
                                </div>
                                <span
                                    className={cn(
                                        'flex size-4 shrink-0 items-center justify-center rounded-[3px] border',
                                        isSelected
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background',
                                    )}
                                >
                                    {isSelected && <Check className="size-3" />}
                                </span>
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                                {theme.description}
                            </p>
                        </button>
                    );
                })}
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
