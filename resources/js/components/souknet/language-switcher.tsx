import { router, usePage } from '@inertiajs/react';
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { update as updateLocale } from '@/routes/locale';
import type { Locale } from '@/types';

const LOCALE_OPTIONS: Array<{ code: Locale; label: string }> = [
    { code: 'ar', label: 'العربية' },
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
];

export function LanguageSwitcher() {
    const { locale } = usePage().props;

    const handleChange = (nextLocale: Locale) => {
        if (nextLocale === locale) {
            return;
        }

        router.post(
            updateLocale().url,
            { locale: nextLocale },
            {
                preserveScroll: true,
                onSuccess: () => {
                    document.documentElement.lang = nextLocale;
                    document.documentElement.dir =
                        nextLocale === 'ar' ? 'rtl' : 'ltr';
                },
            },
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                    aria-label="Switch language"
                >
                    <Globe className="size-3.5" aria-hidden="true" />
                    <span className="uppercase">{locale}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-32">
                {LOCALE_OPTIONS.map((option) => (
                    <DropdownMenuItem
                        key={option.code}
                        onClick={() => handleChange(option.code)}
                        className={
                            option.code === locale
                                ? 'font-semibold text-primary'
                                : ''
                        }
                    >
                        {option.label}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
