import { Head, router } from '@inertiajs/react';
import { History, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type CallAttemptEntry = {
    id: number;
    outcome: string;
    outcome_label: string;
    notes: string | null;
    callback_at: string | null;
    created_at: string;
    organization_name: string;
    store_name: string | null;
    order: {
        ulid: string;
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_name: string | null;
        total_minor: number;
        currency_code: string;
        confirmation_status: string;
        items_count: number;
    };
};

type ConfirmationHistoryProps = {
    attempts: CallAttemptEntry[];
    outcomes: Array<{ value: string; label: string }>;
    filters: {
        outcome: string;
        q: string;
    };
};

function outcomeTone(
    outcome: string,
): 'success' | 'warning' | 'info' | 'destructive' | 'neutral' {
    switch (outcome) {
        case 'confirmed':
            return 'success';
        case 'callback_requested':
            return 'info';
        case 'no_answer':
        case 'busy':
            return 'warning';
        case 'unreachable':
        case 'wrong_number':
        case 'cancelled':
            return 'destructive';
        default:
            return 'neutral';
    }
}

export default function ConfirmationAgentHistory({
    attempts,
    outcomes,
    filters,
}: ConfirmationHistoryProps) {
    const [search, setSearch] = useState(filters.q);

    const applyFilters = (nextOutcome: string, nextSearch: string) => {
        router.get(
            '/agent/confirmation/history',
            {
                ...(nextOutcome && nextOutcome !== 'all'
                    ? { outcome: nextOutcome }
                    : {}),
                ...(nextSearch.trim() ? { q: nextSearch.trim() } : {}),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters(filters.outcome || 'all', search);
    };

    return (
        <>
            <Head title="Call History" />
            <div className="flex flex-1 flex-col gap-4">
                <PageHeader
                    title="Call History"
                    description={`All confirmation call attempts recorded by you (${attempts.length}).`}
                />

                {/* Filter Bar */}
                <div className="flex flex-col gap-3 rounded border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex flex-1 items-center gap-2 sm:max-w-sm"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search order ref, customer, or phone..."
                                className="h-9 ps-8 text-sm"
                            />
                        </div>
                        <Button type="submit" variant="outline" size="sm">
                            Search
                        </Button>
                    </form>

                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                            Outcome:
                        </span>
                        <Select
                            value={filters.outcome || 'all'}
                            onValueChange={(value) =>
                                applyFilters(value, search)
                            }
                        >
                            <SelectTrigger className="h-9 w-48 text-sm">
                                <SelectValue placeholder="All outcomes" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All outcomes
                                </SelectItem>
                                {outcomes.map((o) => (
                                    <SelectItem key={o.value} value={o.value}>
                                        {o.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {attempts.length === 0 ? (
                    <EmptyState
                        icon={History}
                        title="No call history found"
                        description="Call attempts you record in the Confirmation Queue will appear here."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Order
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Customer
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Outcome
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Notes
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Total COD
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Called At
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {attempts.map((attempt) => (
                                    <tr
                                        key={attempt.id}
                                        className="hover:bg-secondary/25"
                                    >
                                        <td className="px-4 py-3 align-top">
                                            <div
                                                dir="ltr"
                                                className="font-mono text-xs font-semibold text-foreground"
                                            >
                                                {attempt.order.reference}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {attempt.store_name ??
                                                    attempt.organization_name}
                                                {' · '}
                                                {attempt.order.items_count}{' '}
                                                item(s)
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <div className="font-medium text-foreground">
                                                {attempt.order.customer_name}
                                            </div>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground tabular-nums"
                                            >
                                                {attempt.order.customer_phone}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <StatusBadge
                                                label={attempt.outcome_label}
                                                tone={outcomeTone(
                                                    attempt.outcome,
                                                )}
                                            />
                                        </td>
                                        <td className="max-w-xs px-4 py-3 align-top text-xs text-muted-foreground">
                                            {attempt.notes || '—'}
                                            {attempt.callback_at && (
                                                <div className="mt-1 text-[11px] text-foreground">
                                                    Callback:{' '}
                                                    {new Date(
                                                        attempt.callback_at,
                                                    ).toLocaleString()}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-end align-top font-medium">
                                            <MoneyDisplay
                                                amountMinor={
                                                    attempt.order.total_minor
                                                }
                                                currency={
                                                    attempt.order.currency_code
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end align-top text-xs text-muted-foreground tabular-nums">
                                            {new Date(
                                                attempt.created_at,
                                            ).toLocaleString()}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}
