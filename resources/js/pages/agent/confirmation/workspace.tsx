import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    Clock,
    Headset,
    Home,
    ListChecks,
    MapPin,
    Pencil,
    Phone,
    PhoneCall,
    Plus,
    PlusCircle,
    Send,
    Trash2,
    Truck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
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
import { update as updateAvailability } from '@/routes/agent/availability';
import { demoAssign, workspace } from '@/routes/agent/confirmation';
import { store as recordAttempt } from '@/routes/agent/confirmation/attempts';

type CatalogVariant = {
    variant_id: number;
    product_name: string;
    variant_name: string;
    price_minor: number;
    currency_code: string;
    available_qty: number;
    track_inventory: boolean;
    allow_overselling: boolean;
};

type DeliveryAccountOption = {
    id: number;
    label: string;
    company_name: string;
    company_code: string;
    home_fee_minor: number | null;
    desk_fee_minor: number | null;
};

type WilayaOption = {
    id: number;
    code: string;
    label: string;
    home_fee_minor: number;
    desk_fee_minor: number;
    desks: string[];
};

type CommuneOption = {
    id: number;
    wilaya_id: number;
    label: string;
};

type AssignedTask = {
    ulid: string;
    organization_name: string;
    status: string;
    priority: number;
    attempt_count: number;
    max_attempts: number;
    expires_at: string;
    catalog: CatalogVariant[];
    delivery_accounts: DeliveryAccountOption[];
    order: {
        reference: string;
        customer_name: string;
        customer_phone: string;
        wilaya_id: number | null;
        wilaya_name: string | null;
        commune_id: number | null;
        commune_name: string | null;
        delivery_type: string;
        desk_name: string | null;
        preferred_delivery_account_id: number | null;
        delivery_address: string | null;
        subtotal_minor: number;
        delivery_fee_minor: number;
        discount_minor: number;
        total_minor: number;
        currency_code: string;
        notes: string | null;
        items: Array<{
            id: number;
            product_variant_id: number | null;
            product_name: string;
            variant_name: string;
            unit_price_minor: number;
            quantity: number;
            line_total_minor: number;
            currency_code: string;
        }>;
        timeline: Array<{
            id: number;
            summary: string;
            actor_name: string;
            created_at: string;
        }>;
    };
    attempts: Array<{
        id: number;
        outcome: string;
        outcome_label: string;
        agent_name: string;
        notes: string | null;
        callback_at: string | null;
        created_at: string;
    }>;
};

type AgentWorkspaceProps = {
    agent: {
        ulid: string;
        availability: string;
        max_active_assignments: number;
        scope: string;
    } | null;
    stats: {
        assigned_count: number;
        attempts_today: number;
        confirmed_today: number;
        max_active_assignments: number;
    };
    tasks: AssignedTask[];
    outcomes: Array<{ value: string; label: string }>;
    wilayas: WilayaOption[];
    communes: CommuneOption[];
};

export default function ConfirmationAgentWorkspace({
    agent,
    stats,
    tasks,
    outcomes,
    wilayas,
    communes,
}: AgentWorkspaceProps) {
    const [selectedUlid, setSelectedUlid] = useState<string | null>(
        tasks[0]?.ulid ?? null,
    );

    const activeTask =
        tasks.find((t) => t.ulid === selectedUlid) ?? tasks[0] ?? null;

    const attemptForm = useForm({
        outcome: 'confirmed',
        notes: '',
        callback_at: '',
    });

    const [assigningDemo, setAssigningDemo] = useState(false);
    const [editingItems, setEditingItems] = useState(false);
    const [savingItems, setSavingItems] = useState(false);
    const [draftItems, setDraftItems] = useState<
        Array<{ product_variant_id: string; quantity: number }>
    >([]);
    const [editingDelivery, setEditingDelivery] = useState(true);
    const [savingDelivery, setSavingDelivery] = useState(false);
    const [deliveryDraft, setDeliveryDraft] = useState<{
        wilaya_id: string;
        commune_id: string;
        delivery_type: 'home' | 'desk';
        desk_name: string;
        delivery_address: string;
        delivery_account_id: string;
    }>({
        wilaya_id: '',
        commune_id: '',
        delivery_type: 'home',
        desk_name: '',
        delivery_address: '',
        delivery_account_id: '',
    });
    const pageErrors = usePage<{ errors?: Record<string, string> }>().props
        .errors;

    const startEditingDelivery = () => {
        if (!activeTask) {
            return;
        }
        const initialWilayaId = activeTask.order.wilaya_id
            ? String(activeTask.order.wilaya_id)
            : wilayas[0]
              ? String(wilayas[0].id)
              : '';
        const initialWilaya = wilayas.find(
            (w) => String(w.id) === initialWilayaId,
        );
        const initialCommunes = communes.filter(
            (c) => String(c.wilaya_id) === initialWilayaId,
        );
        setDeliveryDraft({
            wilaya_id: initialWilayaId,
            commune_id: activeTask.order.commune_id
                ? String(activeTask.order.commune_id)
                : initialCommunes[0]
                  ? String(initialCommunes[0].id)
                  : '',
            delivery_type:
                activeTask.order.delivery_type === 'desk' ? 'desk' : 'home',
            desk_name:
                activeTask.order.desk_name ?? initialWilaya?.desks[0] ?? '',
            delivery_address: activeTask.order.delivery_address ?? '',
            delivery_account_id: activeTask.order.preferred_delivery_account_id
                ? String(activeTask.order.preferred_delivery_account_id)
                : 'default',
        });
        setEditingDelivery(true);
    };

    const selectedDeliveryWilaya = wilayas.find(
        (w) => String(w.id) === deliveryDraft.wilaya_id,
    );
    const filteredCommunes = communes.filter(
        (c) => String(c.wilaya_id) === deliveryDraft.wilaya_id,
    );
    const selectedDeliveryAccount = activeTask?.delivery_accounts.find(
        (a) => String(a.id) === deliveryDraft.delivery_account_id,
    );

    const resolveAccountFee = (
        account: DeliveryAccountOption | undefined,
        type: 'home' | 'desk',
    ): number => {
        if (account) {
            const override =
                type === 'desk'
                    ? account.desk_fee_minor
                    : account.home_fee_minor;
            if (override !== null) {
                return override;
            }
        }
        return selectedDeliveryWilaya
            ? type === 'desk'
                ? selectedDeliveryWilaya.desk_fee_minor
                : selectedDeliveryWilaya.home_fee_minor
            : 0;
    };

    const previewHomeFee = resolveAccountFee(selectedDeliveryAccount, 'home');
    const previewDeskFee = resolveAccountFee(selectedDeliveryAccount, 'desk');
    const previewDeliveryFee =
        deliveryDraft.delivery_type === 'desk'
            ? previewDeskFee
            : previewHomeFee;
    const previewDeliveryTotal = activeTask
        ? Math.max(
              0,
              activeTask.order.subtotal_minor -
                  activeTask.order.discount_minor +
                  previewDeliveryFee,
          )
        : 0;

    const handleSaveDelivery = () => {
        if (!activeTask || !deliveryDraft.wilaya_id) {
            return;
        }
        setSavingDelivery(true);
        router.patch(
            `/agent/confirmation/${activeTask.ulid}/delivery`,
            {
                wilaya_id: Number(deliveryDraft.wilaya_id),
                commune_id: deliveryDraft.commune_id
                    ? Number(deliveryDraft.commune_id)
                    : null,
                delivery_type: deliveryDraft.delivery_type,
                desk_name:
                    deliveryDraft.delivery_type === 'desk'
                        ? deliveryDraft.desk_name || null
                        : null,
                delivery_address:
                    deliveryDraft.delivery_type === 'home'
                        ? deliveryDraft.delivery_address || null
                        : null,
                delivery_account_id:
                    deliveryDraft.delivery_account_id !== 'default' &&
                    deliveryDraft.delivery_account_id !== ''
                        ? Number(deliveryDraft.delivery_account_id)
                        : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setEditingDelivery(false),
                onFinish: () => setSavingDelivery(false),
            },
        );
    };

    const startEditingItems = () => {
        if (!activeTask) {
            return;
        }
        const initial = activeTask.order.items.map((item) => ({
            product_variant_id: String(
                item.product_variant_id ??
                    activeTask.catalog[0]?.variant_id ??
                    '',
            ),
            quantity: item.quantity,
        }));
        setDraftItems(
            initial.length > 0
                ? initial
                : activeTask.catalog[0]
                  ? [
                        {
                            product_variant_id: String(
                                activeTask.catalog[0].variant_id,
                            ),
                            quantity: 1,
                        },
                    ]
                  : [],
        );
        setEditingItems(true);
    };

    const handleSaveItems = () => {
        if (!activeTask || draftItems.length === 0) {
            return;
        }
        setSavingItems(true);
        router.patch(
            `/agent/confirmation/${activeTask.ulid}/items`,
            {
                items: draftItems.map((line) => ({
                    product_variant_id: Number(line.product_variant_id),
                    quantity: Math.max(1, line.quantity),
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => setEditingItems(false),
                onFinish: () => setSavingItems(false),
            },
        );
    };

    const draftSubtotalMinor = activeTask
        ? draftItems.reduce((sum, line) => {
              const variant = activeTask.catalog.find(
                  (v) => String(v.variant_id) === line.product_variant_id,
              );
              return sum + (variant?.price_minor ?? 0) * line.quantity;
          }, 0)
        : 0;
    const draftTotalMinor = activeTask
        ? Math.max(
              0,
              draftSubtotalMinor -
                  activeTask.order.discount_minor +
                  activeTask.order.delivery_fee_minor,
          )
        : 0;

    const handleAvailabilityChange = (availability: string) => {
        router.patch(
            updateAvailability().url,
            { availability },
            { preserveScroll: true },
        );
    };

    const handleDemoAssign = () => {
        setAssigningDemo(true);
        router.post(
            demoAssign().url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setAssigningDemo(false),
            },
        );
    };

    const handleSubmitAttempt = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (activeTask === null) {
            return;
        }

        attemptForm.transform((data) => ({
            outcome: data.outcome,
            notes: data.notes || null,
            callback_at:
                data.outcome === 'callback_requested' && data.callback_at
                    ? data.callback_at
                    : null,
        }));

        attemptForm.post(recordAttempt(activeTask.ulid).url, {
            preserveScroll: true,
            onSuccess: () => {
                attemptForm.reset('notes', 'callback_at');
            },
        });
    };

    return (
        <>
            <Head title="Confirmation Agent Workspace" />
            <div className="flex flex-1 flex-col gap-5">
                <PageHeader
                    title="Confirmation Workspace"
                    description={
                        agent
                            ? `Assigned queue (${tasks.length}/${agent.max_active_assignments}) · Scope: ${agent.scope}`
                            : 'You are not enrolled as an active confirmation agent yet.'
                    }
                    actions={
                        agent ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleDemoAssign}
                                    disabled={assigningDemo}
                                >
                                    <PlusCircle className="me-1.5 size-4" />
                                    {assigningDemo
                                        ? 'Assigning...'
                                        : 'Pick Unconfirmed Order'}
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                    Status:
                                </span>
                                <Select
                                    value={agent.availability}
                                    onValueChange={handleAvailabilityChange}
                                >
                                    <SelectTrigger className="h-8 w-36">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="available">
                                            Available
                                        </SelectItem>
                                        <SelectItem value="busy">
                                            Busy
                                        </SelectItem>
                                        <SelectItem value="offline">
                                            Offline (Release)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        ) : null
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Assigned Queue</span>
                            <ListChecks className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.assigned_count}
                            {stats.max_active_assignments > 0
                                ? ` / ${stats.max_active_assignments}`
                                : ''}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Calls Today</span>
                            <PhoneCall className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.attempts_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Confirmed Today</span>
                            <CheckCircle2 className="size-4 text-emerald-600" />
                        </div>
                        <div className="mt-1.5 text-xl font-semibold tabular-nums">
                            {stats.confirmed_today}
                        </div>
                    </div>
                    <div className="rounded border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Agent Status</span>
                            <Headset className="size-4 text-muted-foreground" />
                        </div>
                        <div className="mt-1.5">
                            <StatusBadge
                                label={agent?.availability ?? 'unassigned'}
                                tone={
                                    agent?.availability === 'available'
                                        ? 'success'
                                        : agent?.availability === 'busy'
                                          ? 'warning'
                                          : 'neutral'
                                }
                            />
                        </div>
                    </div>
                </div>

                {activeTask === null ? (
                    <EmptyState
                        icon={Headset}
                        title="No confirmation tasks assigned"
                        description="Stay set to Available to receive orders automatically from the fair-assignment queue."
                        action={
                            agent ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleDemoAssign}
                                    disabled={assigningDemo}
                                >
                                    <PlusCircle className="me-1.5 size-4" />
                                    {assigningDemo
                                        ? 'Assigning...'
                                        : 'Pick Unconfirmed Order'}
                                </Button>
                            ) : undefined
                        }
                    />
                ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                        {/* Left Pane: Assigned Queue */}
                        <div className="space-y-2 lg:col-span-3">
                            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Assigned Queue ({tasks.length})
                            </h2>
                            <div className="space-y-2">
                                {tasks.map((task) => {
                                    const isSelected =
                                        task.ulid === activeTask.ulid;
                                    return (
                                        <button
                                            key={task.ulid}
                                            type="button"
                                            onClick={() =>
                                                setSelectedUlid(task.ulid)
                                            }
                                            className={`w-full rounded border p-3 text-start transition-colors ${
                                                isSelected
                                                    ? 'border-primary bg-accent/50'
                                                    : 'border-border bg-card hover:bg-secondary/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    dir="ltr"
                                                    className="text-xs font-semibold text-foreground"
                                                >
                                                    {task.order.reference}
                                                </span>
                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                    {task.attempt_count}/
                                                    {task.max_attempts}
                                                </span>
                                            </div>
                                            <div className="mt-1 truncate text-sm font-medium text-foreground">
                                                {task.order.customer_name}
                                            </div>
                                            <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                                                <span className="truncate">
                                                    {task.organization_name}
                                                </span>
                                                <MoneyDisplay
                                                    amountMinor={
                                                        task.order.total_minor
                                                    }
                                                    currency={
                                                        task.order.currency_code
                                                    }
                                                />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Center Pane: Active Order + Call Outcome Form */}
                        <div className="space-y-5 lg:col-span-6">
                            <div className="rounded border border-border bg-card p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                                    <div>
                                        <div className="text-xs text-muted-foreground">
                                            {activeTask.organization_name}
                                        </div>
                                        <h2 className="text-lg font-semibold text-foreground">
                                            {activeTask.order.customer_name}
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            {[
                                                activeTask.order.wilaya_name,
                                                activeTask.order.commune_name,
                                                activeTask.order
                                                    .delivery_type === 'desk'
                                                    ? activeTask.order
                                                          .desk_name ||
                                                      'Stop Desk'
                                                    : activeTask.order
                                                          .delivery_address,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ') ||
                                                'No address provided'}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {/* {!editingDelivery && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={startEditingDelivery}
                                            >
                                                <MapPin className="me-1.5 size-3.5" />
                                                Edit Delivery
                                            </Button>
                                        )} */}
                                        <Button asChild size="sm">
                                            <a
                                                href={`tel:${activeTask.order.customer_phone}`}
                                                dir="ltr"
                                                className="tabular-nums"
                                            >
                                                <Phone className="me-1.5 size-3.5" />
                                                {
                                                    activeTask.order
                                                        .customer_phone
                                                }
                                            </a>
                                        </Button>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-3 text-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-muted-foreground">
                                            Order Items
                                        </span>
                                        {activeTask.catalog.length > 0 &&
                                            !editingItems && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 px-2.5 text-xs"
                                                    onClick={startEditingItems}
                                                >
                                                    <Pencil className="me-1 size-3" />
                                                    Edit Items / Upsell
                                                </Button>
                                            )}
                                    </div>

                                    {editingItems ? (
                                        <div className="space-y-3 rounded border border-border bg-secondary/25 p-3">
                                            {draftItems.map((line, index) => (
                                                <div
                                                    key={`${index}-${line.product_variant_id}`}
                                                    className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
                                                >
                                                    <Select
                                                        value={
                                                            line.product_variant_id
                                                        }
                                                        onValueChange={(
                                                            val,
                                                        ) => {
                                                            setDraftItems(
                                                                (prev) =>
                                                                    prev.map(
                                                                        (
                                                                            row,
                                                                            i,
                                                                        ) =>
                                                                            i ===
                                                                            index
                                                                                ? {
                                                                                      ...row,
                                                                                      product_variant_id:
                                                                                          val,
                                                                                  }
                                                                                : row,
                                                                    ),
                                                            );
                                                        }}
                                                    >
                                                        <SelectTrigger className="h-8 min-w-0 flex-1 text-xs">
                                                            <SelectValue placeholder="Select product" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {activeTask.catalog.map(
                                                                (v) => (
                                                                    <SelectItem
                                                                        key={
                                                                            v.variant_id
                                                                        }
                                                                        value={String(
                                                                            v.variant_id,
                                                                        )}
                                                                    >
                                                                        {
                                                                            v.product_name
                                                                        }
                                                                        {v.variant_name &&
                                                                        v.variant_name !==
                                                                            'Default'
                                                                            ? ` (${v.variant_name})`
                                                                            : ''}{' '}
                                                                        ·{' '}
                                                                        {(
                                                                            v.price_minor /
                                                                            100
                                                                        ).toLocaleString()}{' '}
                                                                        {
                                                                            v.currency_code
                                                                        }
                                                                        {v.track_inventory &&
                                                                        !v.allow_overselling
                                                                            ? ` · ${v.available_qty} in stock`
                                                                            : ''}
                                                                    </SelectItem>
                                                                ),
                                                            )}
                                                        </SelectContent>
                                                    </Select>

                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        max={100}
                                                        dir="ltr"
                                                        className="h-8 w-16 text-xs tabular-nums"
                                                        value={line.quantity}
                                                        onChange={(e) => {
                                                            const parsed =
                                                                Number.parseInt(
                                                                    e.target
                                                                        .value ||
                                                                        '1',
                                                                    10,
                                                                );
                                                            const nextQty =
                                                                Number.isNaN(
                                                                    parsed,
                                                                )
                                                                    ? 1
                                                                    : Math.max(
                                                                          1,
                                                                          Math.min(
                                                                              100,
                                                                              parsed,
                                                                          ),
                                                                      );
                                                            setDraftItems(
                                                                (prev) =>
                                                                    prev.map(
                                                                        (
                                                                            row,
                                                                            i,
                                                                        ) =>
                                                                            i ===
                                                                            index
                                                                                ? {
                                                                                      ...row,
                                                                                      quantity:
                                                                                          nextQty,
                                                                                  }
                                                                                : row,
                                                                    ),
                                                            );
                                                        }}
                                                    />

                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                                        disabled={
                                                            draftItems.length <=
                                                            1
                                                        }
                                                        onClick={() =>
                                                            setDraftItems(
                                                                (prev) =>
                                                                    prev.filter(
                                                                        (
                                                                            _,
                                                                            i,
                                                                        ) =>
                                                                            i !==
                                                                            index,
                                                                    ),
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            ))}

                                            <InputError
                                                message={pageErrors?.items}
                                            />

                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-7 px-2.5 text-xs"
                                                    onClick={() => {
                                                        const first =
                                                            activeTask
                                                                .catalog[0];
                                                        if (!first) {
                                                            return;
                                                        }
                                                        setDraftItems(
                                                            (prev) => [
                                                                ...prev,
                                                                {
                                                                    product_variant_id:
                                                                        String(
                                                                            first.variant_id,
                                                                        ),
                                                                    quantity: 1,
                                                                },
                                                            ],
                                                        );
                                                    }}
                                                >
                                                    <Plus className="me-1 size-3" />
                                                    Add Product (Upsell)
                                                </Button>

                                                <div className="text-xs font-semibold text-foreground">
                                                    New Total:{' '}
                                                    <MoneyDisplay
                                                        amountMinor={
                                                            draftTotalMinor
                                                        }
                                                        currency={
                                                            activeTask.order
                                                                .currency_code
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    onClick={() =>
                                                        setEditingItems(false)
                                                    }
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    disabled={savingItems}
                                                    onClick={handleSaveItems}
                                                >
                                                    {savingItems
                                                        ? 'Saving...'
                                                        : 'Save Items'}
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            {activeTask.order.items.map(
                                                (item) => (
                                                    <div
                                                        key={item.id}
                                                        className="flex items-center justify-between"
                                                    >
                                                        <span>
                                                            <span className="font-medium tabular-nums">
                                                                {item.quantity}×
                                                            </span>{' '}
                                                            {item.product_name}
                                                            {item.variant_name &&
                                                            item.variant_name !==
                                                                'Default'
                                                                ? ` (${item.variant_name})`
                                                                : ''}
                                                        </span>
                                                        <MoneyDisplay
                                                            amountMinor={
                                                                item.line_total_minor
                                                            }
                                                            currency={
                                                                item.currency_code
                                                            }
                                                        />
                                                    </div>
                                                ),
                                            )}
                                            <div className="flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
                                                <span>Total COD</span>
                                                <MoneyDisplay
                                                    amountMinor={
                                                        activeTask.order
                                                            .total_minor
                                                    }
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>

                                {editingDelivery ? (
                                    <div className="mt-4 space-y-3 rounded border border-border bg-secondary/25 p-3.5 text-xs">
                                        <div className="flex items-center justify-between font-semibold text-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Truck className="size-3.5 text-primary" />
                                                Customize Delivery & Carrier
                                            </span>
                                            <span>
                                                Fee:{' '}
                                                <MoneyDisplay
                                                    amountMinor={
                                                        previewDeliveryFee
                                                    }
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </span>
                                        </div>

                                        {activeTask.delivery_accounts.length >
                                            0 && (
                                            <div className="space-y-1">
                                                <Label className="text-xs">
                                                    Delivery Account
                                                </Label>
                                                <Select
                                                    value={
                                                        deliveryDraft.delivery_account_id
                                                    }
                                                    onValueChange={(val) =>
                                                        setDeliveryDraft(
                                                            (d) => ({
                                                                ...d,
                                                                delivery_account_id:
                                                                    val,
                                                            }),
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-8 text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="default">
                                                            Default Rate (
                                                            {(
                                                                (selectedDeliveryWilaya?.home_fee_minor ??
                                                                    0) / 100
                                                            ).toLocaleString()}{' '}
                                                            Home /{' '}
                                                            {(
                                                                (selectedDeliveryWilaya?.desk_fee_minor ??
                                                                    0) / 100
                                                            ).toLocaleString()}{' '}
                                                            Desk{' '}
                                                            {
                                                                activeTask.order
                                                                    .currency_code
                                                            }
                                                            )
                                                        </SelectItem>
                                                        {activeTask.delivery_accounts.map(
                                                            (acc) => {
                                                                const h =
                                                                    resolveAccountFee(
                                                                        acc,
                                                                        'home',
                                                                    );
                                                                const dk =
                                                                    resolveAccountFee(
                                                                        acc,
                                                                        'desk',
                                                                    );
                                                                return (
                                                                    <SelectItem
                                                                        key={
                                                                            acc.id
                                                                        }
                                                                        value={String(
                                                                            acc.id,
                                                                        )}
                                                                    >
                                                                        {
                                                                            acc.company_name
                                                                        }{' '}
                                                                        —{' '}
                                                                        {
                                                                            acc.label
                                                                        }{' '}
                                                                        (
                                                                        {(
                                                                            h /
                                                                            100
                                                                        ).toLocaleString()}{' '}
                                                                        Home /{' '}
                                                                        {(
                                                                            dk /
                                                                            100
                                                                        ).toLocaleString()}{' '}
                                                                        Desk{' '}
                                                                        {
                                                                            activeTask
                                                                                .order
                                                                                .currency_code
                                                                        }
                                                                        )
                                                                    </SelectItem>
                                                                );
                                                            },
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeliveryDraft((d) => ({
                                                        ...d,
                                                        delivery_type: 'home',
                                                    }))
                                                }
                                                className={`flex items-center justify-between rounded border px-2.5 py-2 text-start transition-colors ${
                                                    deliveryDraft.delivery_type ===
                                                    'home'
                                                        ? 'border-primary bg-accent text-foreground'
                                                        : 'border-border bg-card text-muted-foreground'
                                                }`}
                                            >
                                                <span className="inline-flex items-center gap-1.5 font-medium">
                                                    <Home className="size-3.5" />
                                                    Home
                                                </span>
                                                <MoneyDisplay
                                                    amountMinor={previewHomeFee}
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDeliveryDraft((d) => ({
                                                        ...d,
                                                        delivery_type: 'desk',
                                                        desk_name:
                                                            d.desk_name ||
                                                            selectedDeliveryWilaya
                                                                ?.desks[0] ||
                                                            '',
                                                    }))
                                                }
                                                className={`flex items-center justify-between rounded border px-2.5 py-2 text-start transition-colors ${
                                                    deliveryDraft.delivery_type ===
                                                    'desk'
                                                        ? 'border-primary bg-accent text-foreground'
                                                        : 'border-border bg-card text-muted-foreground'
                                                }`}
                                            >
                                                <span className="inline-flex items-center gap-1.5 font-medium">
                                                    <Building2 className="size-3.5" />
                                                    Stop Desk
                                                </span>
                                                <MoneyDisplay
                                                    amountMinor={previewDeskFee}
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </button>
                                        </div>

                                        <div className="grid gap-2 sm:grid-cols-2">
                                            <div className="space-y-1">
                                                <Label className="text-xs">
                                                    Wilaya
                                                </Label>
                                                <Select
                                                    value={
                                                        deliveryDraft.wilaya_id
                                                    }
                                                    onValueChange={(val) => {
                                                        const nextW =
                                                            wilayas.find(
                                                                (w) =>
                                                                    String(
                                                                        w.id,
                                                                    ) === val,
                                                            );
                                                        const nextC =
                                                            communes.filter(
                                                                (c) =>
                                                                    String(
                                                                        c.wilaya_id,
                                                                    ) === val,
                                                            );
                                                        setDeliveryDraft(
                                                            (d) => ({
                                                                ...d,
                                                                wilaya_id: val,
                                                                commune_id:
                                                                    nextC[0]
                                                                        ? String(
                                                                              nextC[0]
                                                                                  .id,
                                                                          )
                                                                        : '',
                                                                desk_name:
                                                                    nextW
                                                                        ?.desks[0] ??
                                                                    '',
                                                            }),
                                                        );
                                                    }}
                                                >
                                                    <SelectTrigger className="h-8 text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {wilayas.map((w) => (
                                                            <SelectItem
                                                                key={w.id}
                                                                value={String(
                                                                    w.id,
                                                                )}
                                                            >
                                                                {w.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-xs">
                                                    Commune
                                                </Label>
                                                <Select
                                                    value={
                                                        deliveryDraft.commune_id
                                                    }
                                                    onValueChange={(val) =>
                                                        setDeliveryDraft(
                                                            (d) => ({
                                                                ...d,
                                                                commune_id: val,
                                                            }),
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-8 text-xs">
                                                        <SelectValue placeholder="Select commune" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {filteredCommunes.map(
                                                            (c) => (
                                                                <SelectItem
                                                                    key={c.id}
                                                                    value={String(
                                                                        c.id,
                                                                    )}
                                                                >
                                                                    {c.label}
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>

                                        {deliveryDraft.delivery_type ===
                                        'desk' ? (
                                            <div className="space-y-1">
                                                <Label className="text-xs">
                                                    Stop Desk Location
                                                </Label>
                                                <Select
                                                    value={
                                                        deliveryDraft.desk_name
                                                    }
                                                    onValueChange={(val) =>
                                                        setDeliveryDraft(
                                                            (d) => ({
                                                                ...d,
                                                                desk_name: val,
                                                            }),
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger className="h-8 text-xs">
                                                        <SelectValue placeholder="Select stop desk" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {(
                                                            selectedDeliveryWilaya?.desks ??
                                                            []
                                                        ).map((desk) => (
                                                            <SelectItem
                                                                key={desk}
                                                                value={desk}
                                                            >
                                                                {desk}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        ) : (
                                            <div className="space-y-1">
                                                <Label className="text-xs">
                                                    Delivery Address
                                                </Label>
                                                <Input
                                                    className="h-8 text-xs"
                                                    value={
                                                        deliveryDraft.delivery_address
                                                    }
                                                    onChange={(e) =>
                                                        setDeliveryDraft(
                                                            (d) => ({
                                                                ...d,
                                                                delivery_address:
                                                                    e.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    placeholder="Street, building, or landmark"
                                                />
                                            </div>
                                        )}

                                        <InputError
                                            message={pageErrors?.delivery}
                                        />

                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                                            <div className="font-semibold text-foreground">
                                                New Total COD:{' '}
                                                <MoneyDisplay
                                                    amountMinor={
                                                        previewDeliveryTotal
                                                    }
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </div>
                                            <div className="flex gap-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    onClick={() =>
                                                        setEditingDelivery(
                                                            false,
                                                        )
                                                    }
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    className="h-7 text-xs"
                                                    disabled={savingDelivery}
                                                    onClick={handleSaveDelivery}
                                                >
                                                    {savingDelivery
                                                        ? 'Saving...'
                                                        : 'Save Delivery'}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-4 grid gap-2 rounded border border-border bg-secondary/20 p-3 text-xs sm:grid-cols-2">
                                        <div>
                                            <span className="text-muted-foreground">
                                                Delivery Type:{' '}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {activeTask.order
                                                    .delivery_type === 'desk'
                                                    ? 'Stop Desk'
                                                    : 'Home Delivery'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">
                                                Delivery Fee:{' '}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                <MoneyDisplay
                                                    amountMinor={
                                                        activeTask.order
                                                            .delivery_fee_minor
                                                    }
                                                    currency={
                                                        activeTask.order
                                                            .currency_code
                                                    }
                                                />
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">
                                                Location:{' '}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {[
                                                    activeTask.order
                                                        .wilaya_name,
                                                    activeTask.order
                                                        .commune_name,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ') || '—'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">
                                                {activeTask.order
                                                    .delivery_type === 'desk'
                                                    ? 'Stop Desk: '
                                                    : 'Address: '}
                                            </span>
                                            <span className="font-medium text-foreground">
                                                {activeTask.order
                                                    .delivery_type === 'desk'
                                                    ? activeTask.order
                                                          .desk_name || '—'
                                                    : activeTask.order
                                                          .delivery_address ||
                                                      '—'}
                                            </span>
                                        </div>
                                        {activeTask.delivery_accounts.length >
                                            0 && (
                                            <div className="sm:col-span-2">
                                                <span className="text-muted-foreground">
                                                    Carrier Account:{' '}
                                                </span>
                                                <span className="font-medium text-foreground">
                                                    {(() => {
                                                        const acc =
                                                            activeTask.delivery_accounts.find(
                                                                (a) =>
                                                                    a.id ===
                                                                    activeTask
                                                                        .order
                                                                        .preferred_delivery_account_id,
                                                            );
                                                        return acc
                                                            ? `${acc.company_name} — ${acc.label}`
                                                            : 'Default Wilaya Rate';
                                                    })()}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <form
                                onSubmit={handleSubmitAttempt}
                                className="space-y-4 rounded border border-border bg-card p-5"
                            >
                                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <PhoneCall className="size-4 text-muted-foreground" />
                                    Record Call Outcome
                                </h3>

                                <div className="space-y-1.5">
                                    <Label htmlFor="outcome">Outcome</Label>
                                    <Select
                                        value={attemptForm.data.outcome}
                                        onValueChange={(value) =>
                                            attemptForm.setData(
                                                'outcome',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="outcome">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {outcomes.map((o) => (
                                                <SelectItem
                                                    key={o.value}
                                                    value={o.value}
                                                >
                                                    {o.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={attemptForm.errors.outcome}
                                    />
                                </div>

                                {attemptForm.data.outcome ===
                                    'callback_requested' && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="callback_at">
                                            Callback Date & Time
                                        </Label>
                                        <Input
                                            id="callback_at"
                                            type="datetime-local"
                                            dir="ltr"
                                            value={attemptForm.data.callback_at}
                                            onChange={(e) =>
                                                attemptForm.setData(
                                                    'callback_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="notes">Call Notes</Label>
                                    <Input
                                        id="notes"
                                        value={attemptForm.data.notes}
                                        onChange={(e) =>
                                            attemptForm.setData(
                                                'notes',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Customer instructions, preferred delivery time..."
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={attemptForm.processing}
                                    className="w-full"
                                >
                                    <Send className="me-1.5 size-4" />
                                    {attemptForm.processing
                                        ? 'Submitting...'
                                        : 'Save Call Outcome'}
                                </Button>
                            </form>
                        </div>

                        {/* Right Pane: Previous Attempts & Timeline */}
                        <div className="space-y-4 lg:col-span-3">
                            <div className="rounded border border-border bg-card p-4">
                                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    Previous Attempts (
                                    {activeTask.attempts.length})
                                </h3>
                                {activeTask.attempts.length === 0 ? (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        No previous contact attempts recorded.
                                    </p>
                                ) : (
                                    <ul className="mt-3 space-y-2.5 text-xs">
                                        {activeTask.attempts.map((a) => (
                                            <li
                                                key={a.id}
                                                className="border-b border-border pb-2 last:border-0"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <StatusBadge
                                                        label={a.outcome_label}
                                                        tone="neutral"
                                                    />
                                                    <span className="text-muted-foreground">
                                                        {a.agent_name}
                                                    </span>
                                                </div>
                                                {a.notes && (
                                                    <p className="mt-1 text-foreground">
                                                        {a.notes}
                                                    </p>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="rounded border border-border bg-card p-4">
                                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    <Clock className="size-3.5" />
                                    Order Timeline
                                </h3>
                                <ol className="mt-3 space-y-2 border-s border-border ps-3 text-xs">
                                    {activeTask.order.timeline.map((event) => (
                                        <li key={event.id}>
                                            <div className="font-medium text-foreground">
                                                {event.summary}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {event.actor_name}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

ConfirmationAgentWorkspace.layout = {
    breadcrumbs: [
        { title: 'Agent Portal', href: workspace() },
        { title: 'Confirmation Workspace', href: workspace() },
    ],
};
