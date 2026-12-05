import { Head, useForm } from '@inertiajs/react';
import { Banknote, CheckSquare } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { dashboard } from '@/routes';
import { index } from '@/routes/dashboard/finance';
import { store as storeRemittance } from '@/routes/dashboard/finance/remittances';

type FinanceIndexProps = {
    summary: {
        held_by_carrier_minor: number;
        reconciled_minor: number;
        discrepancy_minor: number;
        currency_code: string;
    };
    heldShipments: Array<{
        id: number;
        ulid: string;
        order_reference: string;
        customer_name: string;
        tracking_number: string | null;
        account_ulid: string;
        account_label: string;
        cod_amount_minor: number;
        currency_code: string;
    }>;
    remittances: Array<{
        ulid: string;
        reference: string;
        account_label: string;
        expected_gross_minor: number;
        carrier_fees_minor: number;
        expected_net_minor: number;
        received_minor: number;
        discrepancy_minor: number;
        currency_code: string;
        status: string;
        reconciled_at: string;
    }>;
    accounts: Array<{ ulid: string; label: string }>;
    canReconcile: boolean;
};

export default function FinanceIndex({
    summary,
    heldShipments,
    remittances,
    accounts,
    canReconcile,
}: FinanceIndexProps) {
    const form = useForm({
        delivery_account_ulid: accounts[0]?.ulid ?? '',
        reference: '',
        shipment_ids: [] as number[],
        carrier_fees_dzd: '0',
        received_dzd: '',
        notes: '',
    });

    const toggleShipment = (id: number) => {
        const exists = form.data.shipment_ids.includes(id);
        form.setData(
            'shipment_ids',
            exists
                ? form.data.shipment_ids.filter((item) => item !== id)
                : [...form.data.shipment_ids, id],
        );
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const feesMinor = Math.max(
            0,
            Math.round(
                Number.parseFloat(form.data.carrier_fees_dzd || '0') * 100,
            ),
        );
        const receivedMinor = Math.max(
            0,
            Math.round(Number.parseFloat(form.data.received_dzd || '0') * 100),
        );

        form.transform((data) => ({
            delivery_account_ulid: data.delivery_account_ulid,
            reference: data.reference,
            shipment_ids: data.shipment_ids,
            carrier_fees_minor: feesMinor,
            received_minor: receivedMinor,
            notes: data.notes || null,
        }));

        form.post(storeRemittance().url, {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'reference',
                    'shipment_ids',
                    'received_dzd',
                    'notes',
                ),
        });
    };

    return (
        <>
            <Head title="Finance & COD Reconciliation" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Finance & COD Reconciliation"
                    description="Track carrier-held COD cash, record remittances, and detect payout discrepancies in exact DZD minor units."
                />

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground">
                            Held by Carriers (Awaiting Remittance)
                        </div>
                        <div className="mt-2 text-2xl font-semibold text-warning">
                            <MoneyDisplay
                                amountMinor={summary.held_by_carrier_minor}
                                currency={summary.currency_code}
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground">
                            Total Remitted & Received
                        </div>
                        <div className="mt-2 text-2xl font-semibold text-success">
                            <MoneyDisplay
                                amountMinor={summary.reconciled_minor}
                                currency={summary.currency_code}
                            />
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-5">
                        <div className="text-xs text-muted-foreground">
                            Net Reconciliation Discrepancy
                        </div>
                        <div className="mt-2 text-2xl font-semibold text-foreground">
                            <MoneyDisplay
                                amountMinor={summary.discrepancy_minor}
                                currency={summary.currency_code}
                            />
                        </div>
                    </div>
                </div>

                {canReconcile && heldShipments.length > 0 && (
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-4 rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Reconcile Carrier Remittance Batch
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="delivery_account_ulid">
                                    Delivery Account
                                </Label>
                                <Select
                                    value={form.data.delivery_account_ulid}
                                    onValueChange={(v) =>
                                        form.setData('delivery_account_ulid', v)
                                    }
                                >
                                    <SelectTrigger id="delivery_account_ulid">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {accounts.map((a) => (
                                            <SelectItem
                                                key={a.ulid}
                                                value={a.ulid}
                                            >
                                                {a.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="reference">
                                    Remittance Ref
                                </Label>
                                <Input
                                    id="reference"
                                    dir="ltr"
                                    value={form.data.reference}
                                    onChange={(e) =>
                                        form.setData(
                                            'reference',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="REM-2026-001"
                                    required
                                />
                                <InputError message={form.errors.reference} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="carrier_fees_dzd">
                                    Carrier Fees (DZD)
                                </Label>
                                <Input
                                    id="carrier_fees_dzd"
                                    type="number"
                                    min="0"
                                    dir="ltr"
                                    value={form.data.carrier_fees_dzd}
                                    onChange={(e) =>
                                        form.setData(
                                            'carrier_fees_dzd',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="received_dzd">
                                    Received Net (DZD)
                                </Label>
                                <Input
                                    id="received_dzd"
                                    type="number"
                                    min="0"
                                    dir="ltr"
                                    value={form.data.received_dzd}
                                    onChange={(e) =>
                                        form.setData(
                                            'received_dzd',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="max-h-56 overflow-y-auto rounded border border-border">
                            <table className="w-full border-collapse text-start text-xs">
                                <thead>
                                    <tr className="border-b border-border bg-secondary/40 text-muted-foreground">
                                        <th className="px-3 py-2 text-start">
                                            Select
                                        </th>
                                        <th className="px-3 py-2 text-start">
                                            Order / Tracking
                                        </th>
                                        <th className="px-3 py-2 text-start">
                                            Account
                                        </th>
                                        <th className="px-3 py-2 text-end">
                                            COD Held
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {heldShipments.map((s) => (
                                        <tr key={s.id}>
                                            <td className="px-3 py-2">
                                                <Checkbox
                                                    checked={form.data.shipment_ids.includes(
                                                        s.id,
                                                    )}
                                                    onCheckedChange={() =>
                                                        toggleShipment(s.id)
                                                    }
                                                />
                                            </td>
                                            <td className="px-3 py-2">
                                                <span
                                                    dir="ltr"
                                                    className="font-medium text-foreground"
                                                >
                                                    {s.order_reference}
                                                </span>{' '}
                                                <span
                                                    dir="ltr"
                                                    className="text-muted-foreground"
                                                >
                                                    ({s.tracking_number})
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-muted-foreground">
                                                {s.account_label}
                                            </td>
                                            <td className="px-3 py-2 text-end font-medium">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        s.cod_amount_minor
                                                    }
                                                    currency={s.currency_code}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <InputError message={form.errors.shipment_ids} />

                        <Button
                            type="submit"
                            size="sm"
                            disabled={
                                form.processing ||
                                form.data.shipment_ids.length === 0
                            }
                        >
                            <CheckSquare className="me-1.5 size-4" />
                            Reconcile Selected Shipments
                        </Button>
                    </form>
                )}

                {remittances.length === 0 ? (
                    <EmptyState
                        icon={Banknote}
                        title="No carrier remittances reconciled yet"
                        description="Delivered COD shipments move to Held by Carrier and can be reconciled in batches here."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Reference
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Expected Net
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Received
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Discrepancy
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {remittances.map((r) => (
                                    <tr key={r.ulid}>
                                        <td className="px-4 py-3">
                                            <div
                                                dir="ltr"
                                                className="font-medium text-foreground"
                                            >
                                                {r.reference}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {r.account_label}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <MoneyDisplay
                                                amountMinor={
                                                    r.expected_net_minor
                                                }
                                                currency={r.currency_code}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end font-medium">
                                            <MoneyDisplay
                                                amountMinor={r.received_minor}
                                                currency={r.currency_code}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <MoneyDisplay
                                                amountMinor={
                                                    r.discrepancy_minor
                                                }
                                                currency={r.currency_code}
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={r.status}
                                                tone={
                                                    r.status === 'reconciled'
                                                        ? 'success'
                                                        : 'destructive'
                                                }
                                            />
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

FinanceIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Finance', href: index() },
    ],
};
