import { Head, router, useForm } from '@inertiajs/react';
import {
    Check,
    Code2,
    Copy,
    DownloadCloud,
    Eye,
    EyeOff,
    Play,
    Plug,
    Plus,
    Power,
    RefreshCw,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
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
import {
    destroy,
    index,
    regenerateSecret,
    store,
    sync,
    testImport,
    toggle,
} from '@/routes/dashboard/integrations';

type IntegrationRow = {
    ulid: string;
    platform: string;
    platform_label: string;
    name: string;
    store_name: string | null;
    external_store_url: string | null;
    webhook_url: string;
    webhook_secret: string;
    has_api_credentials: boolean;
    can_sync: boolean;
    default_variant_label: string | null;
    is_active: boolean;
    auto_enqueue_confirmation: boolean;
    orders_imported_count: number;
    last_synced_at: string | null;
    last_error: string | null;
};

type PlatformOption = {
    value: string;
    label: string;
    description: string;
};

type VariantOption = {
    id: number;
    label: string;
};

type IntegrationsIndexProps = {
    integrations: IntegrationRow[];
    variants: VariantOption[];
    platforms: PlatformOption[];
    hasActiveStore: boolean;
    canManage: boolean;
};

function buildExampleCurl(integration: IntegrationRow): string {
    if (integration.platform === 'google_sheets') {
        return `// Google Sheets Apps Script (Extensions -> Apps Script)
function onFormSubmit(e) {
  const sheet = e.range.getSheet();
  const row = e.range.getRow();
  const v = sheet.getRange(row, 1, 1, 7).getValues()[0];
  // Columns: [Timestamp, Name, Phone, Wilaya, Address, SKU, Quantity]
  UrlFetchApp.fetch("${integration.webhook_url}", {
    method: "post",
    contentType: "application/json",
    headers: { "X-Souknet-Secret": "${integration.webhook_secret}" },
    payload: JSON.stringify({
      external_reference: "SHEET-" + sheet.getSheetId() + "-ROW-" + row,
      customer_name: String(v[1] || ""),
      customer_phone: String(v[2] || ""),
      wilaya_code: String(v[3] || ""),
      delivery_address: String(v[4] || ""),
      delivery_fee_dzd: 400,
      items: [{ sku: String(v[5] || ""), quantity: Number(v[6] || 1) }]
    })
  });
}`;
    }

    const sampleBody =
        integration.platform === 'shopify'
            ? JSON.stringify(
                  {
                      id: 'SHP-1001',
                      shipping_address: {
                          first_name: 'Karim',
                          last_name: 'Benali',
                          phone: '0550123456',
                          province: 'Alger',
                          address1: 'Hydra, Alger',
                      },
                      shipping_lines: [{ price: '400' }],
                      line_items: [{ sku: 'YOUR-SKU', quantity: 1 }],
                  },
                  null,
                  2,
              )
            : integration.platform === 'woocommerce'
              ? JSON.stringify(
                    {
                        id: 'WOO-1001',
                        billing: {
                            first_name: 'Karim',
                            last_name: 'Benali',
                            phone: '0550123456',
                            state: 'Alger',
                            address_1: 'Hydra, Alger',
                        },
                        shipping_total: '400',
                        line_items: [{ sku: 'YOUR-SKU', quantity: 1 }],
                    },
                    null,
                    2,
                )
              : JSON.stringify(
                    {
                        external_reference: 'EXT-1001',
                        customer_name: 'Karim Benali',
                        customer_phone: '0550123456',
                        wilaya_code: '16',
                        delivery_address: 'Hydra, Alger',
                        delivery_fee_dzd: 400,
                        items: [{ sku: 'YOUR-SKU', quantity: 1 }],
                    },
                    null,
                    2,
                );

    return `curl -X POST "${integration.webhook_url}" \\
  -H "Content-Type: application/json" \\
  -H "X-Souknet-Secret: ${integration.webhook_secret}" \\
  -d '${sampleBody}'`;
}

export default function IntegrationsIndex({
    integrations,
    variants,
    platforms,
    hasActiveStore,
    canManage,
}: IntegrationsIndexProps) {
    const [revealedSecrets, setRevealedSecrets] = useState<
        Record<string, boolean>
    >({});
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [expandedSnippet, setExpandedSnippet] = useState<
        Record<string, boolean>
    >({});

    const form = useForm({
        platform: platforms[0]?.value ?? 'shopify',
        name: '',
        external_store_url: '',
        api_key: '',
        api_secret: '',
        default_product_variant_id: '',
        auto_enqueue_confirmation: true,
        sync_on_create: true,
    });

    const selectedPlatform = platforms.find(
        (p) => p.value === form.data.platform,
    );

    const handleCreate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            external_store_url: data.external_store_url || null,
            api_key: data.api_key || null,
            api_secret: data.api_secret || null,
            default_product_variant_id:
                data.default_product_variant_id &&
                data.default_product_variant_id !== 'none'
                    ? Number(data.default_product_variant_id)
                    : null,
        }));
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'name',
                    'external_store_url',
                    'api_key',
                    'api_secret',
                ),
        });
    };

    const copyText = (key: string, text: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(text);
            setCopiedKey(key);
            window.setTimeout(() => setCopiedKey(null), 1500);
        }
    };

    return (
        <>
            <Head title="Integrations" />
            <div className="flex flex-1 flex-col gap-4">
                <PageHeader
                    title="Store Integrator"
                    description="Connect Shopify, WooCommerce, Google Sheets, or custom webhooks to import COD orders automatically into your store."
                />

                {canManage && hasActiveStore && (
                    <SettingsCard
                        onSubmit={handleCreate}
                        footer={
                            <Button type="submit" disabled={form.processing}>
                                <Plus className="me-1.5 size-4" />
                                {form.processing
                                    ? 'Connecting...'
                                    : 'Connect Integration'}
                            </Button>
                        }
                    >
                        <SettingsSection
                            title="Connect External Platform"
                            description={
                                selectedPlatform?.description ??
                                'Generate a dedicated webhook URL and secret for receiving orders from external platforms.'
                            }
                        >
                            <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="int-platform">
                                        Platform
                                    </Label>
                                    <Select
                                        value={form.data.platform}
                                        onValueChange={(value) =>
                                            form.setData('platform', value)
                                        }
                                    >
                                        <SelectTrigger id="int-platform">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {platforms.map((p) => (
                                                <SelectItem
                                                    key={p.value}
                                                    value={p.value}
                                                >
                                                    {p.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.platform}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="int-name">
                                        Integration Name
                                    </Label>
                                    <Input
                                        id="int-name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        placeholder="e.g. Main Shopify Store"
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="int-url">
                                        {form.data.platform === 'google_sheets'
                                            ? 'Google Sheet URL (for initial sync)'
                                            : form.data.platform ===
                                                'custom_webhook'
                                              ? 'Orders GET Endpoint URL (Optional)'
                                              : 'External Store URL (for initial sync)'}
                                    </Label>
                                    <Input
                                        id="int-url"
                                        type="url"
                                        dir="ltr"
                                        value={form.data.external_store_url}
                                        onChange={(e) =>
                                            form.setData(
                                                'external_store_url',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={
                                            form.data.platform ===
                                            'google_sheets'
                                                ? 'https://docs.google.com/spreadsheets/d/...'
                                                : form.data.platform ===
                                                    'woocommerce'
                                                  ? 'https://myshop.com'
                                                  : 'https://myshop.myshopify.com'
                                        }
                                    />
                                    <InputError
                                        message={form.errors.external_store_url}
                                    />
                                </div>

                                {form.data.platform !== 'google_sheets' && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="int-api-key">
                                            {form.data.platform === 'shopify'
                                                ? 'Admin API Access Token (Optional)'
                                                : form.data.platform ===
                                                    'woocommerce'
                                                  ? 'Consumer Key (ck_...)'
                                                  : 'API Bearer Token (Optional)'}
                                        </Label>
                                        <Input
                                            id="int-api-key"
                                            type="password"
                                            dir="ltr"
                                            value={form.data.api_key}
                                            onChange={(e) =>
                                                form.setData(
                                                    'api_key',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                form.data.platform === 'shopify'
                                                    ? 'shpat_...'
                                                    : form.data.platform ===
                                                        'woocommerce'
                                                      ? 'ck_...'
                                                      : 'Bearer token'
                                            }
                                        />
                                        <InputError
                                            message={form.errors.api_key}
                                        />
                                    </div>
                                )}

                                {form.data.platform === 'woocommerce' && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="int-api-secret">
                                            Consumer Secret (cs_...)
                                        </Label>
                                        <Input
                                            id="int-api-secret"
                                            type="password"
                                            dir="ltr"
                                            value={form.data.api_secret}
                                            onChange={(e) =>
                                                form.setData(
                                                    'api_secret',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="cs_..."
                                        />
                                        <InputError
                                            message={form.errors.api_secret}
                                        />
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="int-variant">
                                        Default Fallback Variant (Optional)
                                    </Label>
                                    <Select
                                        value={
                                            form.data
                                                .default_product_variant_id ||
                                            'none'
                                        }
                                        onValueChange={(value) =>
                                            form.setData(
                                                'default_product_variant_id',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="int-variant">
                                            <SelectValue placeholder="Match by SKU only" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">
                                                Match by SKU only
                                            </SelectItem>
                                            {variants.map((v) => (
                                                <SelectItem
                                                    key={v.id}
                                                    value={String(v.id)}
                                                >
                                                    {v.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={
                                            form.errors
                                                .default_product_variant_id
                                        }
                                    />
                                </div>

                                <div className="flex flex-col gap-2 sm:col-span-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="int-auto-confirm"
                                            checked={
                                                form.data
                                                    .auto_enqueue_confirmation
                                            }
                                            onCheckedChange={(checked) =>
                                                form.setData(
                                                    'auto_enqueue_confirmation',
                                                    Boolean(checked),
                                                )
                                            }
                                        />
                                        <Label
                                            htmlFor="int-auto-confirm"
                                            className="text-xs font-normal"
                                        >
                                            Automatically require confirmation
                                            for imported orders
                                        </Label>
                                    </div>

                                    {form.data.external_store_url && (
                                        <div className="flex items-center space-x-2">
                                            <Checkbox
                                                id="int-sync-on-create"
                                                checked={
                                                    form.data.sync_on_create
                                                }
                                                onCheckedChange={(checked) =>
                                                    form.setData(
                                                        'sync_on_create',
                                                        Boolean(checked),
                                                    )
                                                }
                                            />
                                            <Label
                                                htmlFor="int-sync-on-create"
                                                className="text-xs font-normal"
                                            >
                                                Sync existing orders immediately
                                                after connecting
                                            </Label>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </SettingsSection>
                    </SettingsCard>
                )}

                {integrations.length === 0 ? (
                    <EmptyState
                        icon={Plug}
                        title="No integrations connected yet"
                        description="Connect Shopify, WooCommerce, Google Sheets, or any webhook to start importing external orders automatically."
                    />
                ) : (
                    <div className="space-y-3">
                        {integrations.map((integration) => {
                            const isRevealed = Boolean(
                                revealedSecrets[integration.ulid],
                            );
                            const isSnippetOpen = Boolean(
                                expandedSnippet[integration.ulid],
                            );

                            return (
                                <div
                                    key={integration.ulid}
                                    className="rounded border border-border bg-card p-5"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-semibold text-foreground">
                                                    {integration.name}
                                                </h3>
                                                <StatusBadge
                                                    label={
                                                        integration.platform_label
                                                    }
                                                    tone="info"
                                                />
                                                <StatusBadge
                                                    label={
                                                        integration.is_active
                                                            ? 'active'
                                                            : 'paused'
                                                    }
                                                    tone={
                                                        integration.is_active
                                                            ? 'success'
                                                            : 'neutral'
                                                    }
                                                />
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                <span>
                                                    Imported:{' '}
                                                    <strong className="text-foreground tabular-nums">
                                                        {
                                                            integration.orders_imported_count
                                                        }
                                                    </strong>
                                                </span>
                                                {integration.default_variant_label && (
                                                    <span>
                                                        Fallback:{' '}
                                                        {
                                                            integration.default_variant_label
                                                        }
                                                    </span>
                                                )}
                                                {integration.last_synced_at && (
                                                    <span dir="ltr">
                                                        Last sync:{' '}
                                                        {new Date(
                                                            integration.last_synced_at,
                                                        ).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {canManage && (
                                            <div className="flex flex-wrap items-center gap-2">
                                                {integration.can_sync && (
                                                    <Button
                                                        type="button"
                                                        variant="default"
                                                        size="sm"
                                                        onClick={() =>
                                                            router.post(
                                                                sync(
                                                                    integration.ulid,
                                                                ).url,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <DownloadCloud className="me-1.5 size-3.5" />
                                                        Sync Existing Orders
                                                    </Button>
                                                )}
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.post(
                                                            testImport(
                                                                integration.ulid,
                                                            ).url,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Play className="me-1.5 size-3.5" />
                                                    Test Import
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.patch(
                                                            toggle(
                                                                integration.ulid,
                                                            ).url,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Power className="me-1.5 size-3.5" />
                                                    {integration.is_active
                                                        ? 'Pause'
                                                        : 'Activate'}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-muted-foreground hover:text-destructive"
                                                    onClick={() =>
                                                        router.delete(
                                                            destroy(
                                                                integration.ulid,
                                                            ).url,
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {integration.last_error && (
                                        <p className="mt-3 rounded border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                                            Last error: {integration.last_error}
                                        </p>
                                    )}

                                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <div className="text-[11px] font-medium text-muted-foreground">
                                                Webhook Endpoint (POST)
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <code
                                                    dir="ltr"
                                                    className="flex-1 truncate rounded border border-border bg-secondary/40 px-2.5 py-1.5 font-mono text-xs"
                                                >
                                                    {integration.webhook_url}
                                                </code>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-8 shrink-0"
                                                    onClick={() =>
                                                        copyText(
                                                            `url-${integration.ulid}`,
                                                            integration.webhook_url,
                                                        )
                                                    }
                                                >
                                                    {copiedKey ===
                                                    `url-${integration.ulid}` ? (
                                                        <Check className="size-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="text-[11px] font-medium text-muted-foreground">
                                                Webhook Secret (
                                                <code>X-Souknet-Secret</code>)
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <code
                                                    dir="ltr"
                                                    className="flex-1 truncate rounded border border-border bg-secondary/40 px-2.5 py-1.5 font-mono text-xs"
                                                >
                                                    {isRevealed
                                                        ? integration.webhook_secret
                                                        : '••••••••••••••••••••••••••••••••'}
                                                </code>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-8 shrink-0"
                                                    onClick={() =>
                                                        setRevealedSecrets(
                                                            (prev) => ({
                                                                ...prev,
                                                                [integration.ulid]:
                                                                    !prev[
                                                                        integration
                                                                            .ulid
                                                                    ],
                                                            }),
                                                        )
                                                    }
                                                >
                                                    {isRevealed ? (
                                                        <EyeOff className="size-3.5" />
                                                    ) : (
                                                        <Eye className="size-3.5" />
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-8 shrink-0"
                                                    onClick={() =>
                                                        copyText(
                                                            `sec-${integration.ulid}`,
                                                            integration.webhook_secret,
                                                        )
                                                    }
                                                >
                                                    {copiedKey ===
                                                    `sec-${integration.ulid}` ? (
                                                        <Check className="size-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                </Button>
                                                {canManage && (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="size-8 shrink-0"
                                                        title="Regenerate secret"
                                                        onClick={() =>
                                                            router.post(
                                                                regenerateSecret(
                                                                    integration.ulid,
                                                                ).url,
                                                                {},
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <RefreshCw className="size-3.5" />
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setExpandedSnippet((prev) => ({
                                                    ...prev,
                                                    [integration.ulid]:
                                                        !prev[integration.ulid],
                                                }))
                                            }
                                            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                                        >
                                            <Code2 className="size-3.5" />
                                            {isSnippetOpen
                                                ? 'Hide setup payload example'
                                                : 'Show setup payload example'}
                                        </button>

                                        {isSnippetOpen && (
                                            <pre
                                                dir="ltr"
                                                className="mt-2 overflow-x-auto rounded border border-border bg-secondary/40 p-3 font-mono text-[11px] leading-relaxed text-foreground"
                                            >
                                                {buildExampleCurl(integration)}
                                            </pre>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}

IntegrationsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Integrations', href: index() },
    ],
};
