import { cn } from '@/lib/utils';

type MoneyDisplayProps = {
    /** Integer minor units (e.g. 250000 = 2,500 DZD). */
    amountMinor: number;
    currency?: string;
    className?: string;
};

export function MoneyDisplay({
    amountMinor,
    currency = 'DZD',
    className,
}: MoneyDisplayProps) {
    const sign = amountMinor < 0 ? '-' : '';
    const abs = Math.abs(amountMinor);
    const major = Math.floor(abs / 100);
    const minor = abs % 100;

    const formattedMajor = new Intl.NumberFormat('en-US').format(major);
    const formatted =
        minor === 0
            ? `${sign}${formattedMajor} ${currency}`
            : `${sign}${formattedMajor}.${String(minor).padStart(2, '0')} ${currency}`;

    return (
        <span dir="ltr" className={cn('inline-block tabular-nums', className)}>
            {formatted}
        </span>
    );
}
