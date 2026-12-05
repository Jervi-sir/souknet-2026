import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus, RefreshCw, Send, Truck } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { MoneyDisplay } from '@/components/souknet/money-display';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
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
import { index } from '@/routes/dashboard/delivery';
import {
    store as storeAccount,
    sync,
} from '@/routes/dashboard/delivery/accounts';
import { store as storeShipment } from '@/routes/dashboard/delivery/shipments';
import { show as showOrder } from '@/routes/dashboard/orders';

type DeliveryPageProps = {
    companies: Array<{
        id: number;
        code: string;
        name: string;
        capabilities: string[];
    }>;
    accounts: Array<{
        ulid: string;
        label: string;
        company_name: string;
        is_active: boolean;
        credentials_valid: boolean;
        sync_interval_minutes: number;
        last_synced_at: string | null;
        consecutive_failures: number;
        last_error: string | null;
    }>;
    shipments: Array<{
        ulid: string;
        order_ulid: string;
        order_reference: string;
        customer_name: string;
        account_label: string;
        tracking_number: string | null;
        delivery_method: string;
        status: string;
        raw_provider_status: string | null;
        cod_amount_minor: number;
        currency_code: string;
        cod_settlement_status: string;
        last_error: string | null;
    }>;
    readyOrders: Array<{ ulid: string; label: string }>;
    canManageAccounts: boolean;
};

export default function DeliveryDashboard({
    companies,
    accounts,
    shipments,
    readyOrders,
    canManageAccounts,
}: DeliveryPageProps) {
    const accountForm = useForm({
        delivery_company_id: companies[0] ? String(companies[0].id) : '',
        label: '',
        api_id: '',
        api_token: '',
        api_key: '',
    });

    const shipmentForm = useForm({
        order_ulid: readyOrders[0]?.ulid ?? '',
        delivery_account_ulid: accounts[0]?.ulid ?? '',
        delivery_method: 'home',
    });

    const handleConnectAccount = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        accountForm.transform((data) => ({
            ...data,
            delivery_company_id: Number(data.delivery_company_id),
        }));
        accountForm.post(storeAccount().url, {
            preserveScroll: true,
            onSuccess: () =>
                accountForm.reset('label', 'api_id', 'api_token', 'api_key'),
        });
    };

    const handleCreateShipment = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        shipmentForm.post(storeShipment().url, { preserveScroll: true });
    };

    const handleSyncAccount = (accountUlid: string) => {
        router.post(sync(accountUlid).url, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Delivery & Shipments" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Delivery & Logistics"
                    description="Connect encrypted carrier accounts, submit idempotent shipments, and monitor account-centric tracking sync."
                />

                <div className="grid gap-6 lg:grid-cols-2">
                    {canManageAccounts && (
                        <form
                            onSubmit={handleConnectAccount}
                            className="space-y-4 rounded border border-border bg-card p-5"
                        >
                            <h2 className="text-sm font-semibold text-foreground">
                                Connect Carrier Account
                            </h2>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="delivery_company_id">
                                        Carrier
                                    </Label>
                                    <Select
                                        value={
                                            accountForm.data.delivery_company_id
                                        }
                                        onValueChange={(value) =>
                                            accountForm.setData(
                                                'delivery_company_id',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="delivery_company_id">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {companies.map((c) => (
                                                <SelectItem
                                                    key={c.id}
                                                    value={String(c.id)}
                                                >
                                                    {c.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="label">Account Label</Label>
                                    <Input
                                        id="label"
                                        value={accountForm.data.label}
                                        onChange={(e) =>
                                            accountForm.setData(
                                                'label',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Yalidine Algiers Main"
                                        required
                                    />
                                    <InputError
                                        message={accountForm.errors.label}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="api_id">
                                        API ID / Key (if required)
                                    </Label>
                                    <Input
                                        id="api_id"
                                        dir="ltr"
                                        value={accountForm.data.api_id}
                                        onChange={(e) =>
                                            accountForm.setData(
                                                'api_id',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="api_token">API Token</Label>
                                    <Input
                                        id="api_token"
                                        type="password"
                                        dir="ltr"
                                        value={accountForm.data.api_token}
                                        onChange={(e) =>
                                            accountForm.setData(
                                                'api_token',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={accountForm.errors.api_token}
                                    />
                                </div>
                            </div>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={accountForm.processing}
                            >
                                <Plus className="me-1.5 size-4" />
                                Connect Encrypted Account
                            </Button>
                        </form>
                    )}

                    <form
                        onSubmit={handleCreateShipment}
                        className="space-y-4 rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Submit Accepted Order to Carrier
                        </h2>
                        <div className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="order_ulid">
                                    Accepted Order
                                </Label>
                                <Select
                                    value={shipmentForm.data.order_ulid}
                                    onValueChange={(value) =>
                                        shipmentForm.setData(
                                            'order_ulid',
                                            value,
                                        )
                                    }
                                >
                                    <SelectTrigger id="order_ulid">
                                        <SelectValue placeholder="Select order" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {readyOrders.map((o) => (
                                            <SelectItem
                                                key={o.ulid}
                                                value={o.ulid}
                                            >
                                                {o.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError
                                    message={shipmentForm.errors.order_ulid}
                                />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="delivery_account_ulid">
                                        Delivery Account
                                    </Label>
                                    <Select
                                        value={
                                            shipmentForm.data
                                                .delivery_account_ulid
                                        }
                                        onValueChange={(value) =>
                                            shipmentForm.setData(
                                                'delivery_account_ulid',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="delivery_account_ulid">
                                            <SelectValue placeholder="Select account" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {accounts.map((a) => (
                                                <SelectItem
                                                    key={a.ulid}
                                                    value={a.ulid}
                                                >
                                                    {a.label} ({a.company_name})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="delivery_method">
                                        Delivery Method
                                    </Label>
                                    <Select
                                        value={
                                            shipmentForm.data.delivery_method
                                        }
                                        onValueChange={(value) =>
                                            shipmentForm.setData(
                                                'delivery_method',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="delivery_method">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="home">
                                                Home Delivery
                                            </SelectItem>
                                            <SelectItem value="stop_desk">
                                                Stop Desk / Pickup Point
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={
                                shipmentForm.processing ||
                                accounts.length === 0 ||
                                readyOrders.length === 0
                            }
                        >
                            <Send className="me-1.5 size-4" />
                            Create Shipment
                        </Button>
                    </form>
                </div>

                {accounts.length > 0 && (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Connected Account
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Health
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Last Sync
                                    </th>
                                    <th className="px-4 py-3 text-end">Sync</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {accounts.map((account) => (
                                    <tr key={account.ulid}>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-foreground">
                                                {account.label}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {account.company_name} · every{' '}
                                                {account.sync_interval_minutes}m
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    account.credentials_valid
                                                        ? 'Healthy'
                                                        : 'Invalid Credentials'
                                                }
                                                tone={
                                                    account.credentials_valid
                                                        ? 'success'
                                                        : 'destructive'
                                                }
                                            />
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-xs text-muted-foreground"
                                        >
                                            {account.last_synced_at ?? 'Never'}
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    handleSyncAccount(
                                                        account.ulid,
                                                    )
                                                }
                                            >
                                                <RefreshCw className="me-1.5 size-3.5" />
                                                Sync Now
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {shipments.length === 0 ? (
                    <EmptyState
                        icon={Truck}
                        title="No shipments yet"
                        description="Connect a delivery account above and submit accepted orders to generate tracking numbers."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Order / Tracking
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Account
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        COD Settlement
                                    </th>
                                    <th className="px-4 py-3 text-end">COD</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {shipments.map((s) => (
                                    <tr key={s.ulid}>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={
                                                    showOrder(s.order_ulid).url
                                                }
                                                dir="ltr"
                                                className="font-medium text-primary hover:underline"
                                            >
                                                {s.order_reference}
                                            </Link>
                                            <div
                                                dir="ltr"
                                                className="text-xs text-muted-foreground tabular-nums"
                                            >
                                                {s.tracking_number ?? 'Pending'}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">
                                            {s.account_label}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={s.status}
                                                tone={
                                                    s.status === 'delivered'
                                                        ? 'success'
                                                        : s.status ===
                                                                'delivery_failed' ||
                                                            s.status ===
                                                                'returning'
                                                          ? 'destructive'
                                                          : 'info'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={s.cod_settlement_status}
                                                tone="neutral"
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end font-medium">
                                            <MoneyDisplay
                                                amountMinor={s.cod_amount_minor}
                                                currency={s.currency_code}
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

DeliveryDashboard.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Delivery', href: index() },
    ],
};
