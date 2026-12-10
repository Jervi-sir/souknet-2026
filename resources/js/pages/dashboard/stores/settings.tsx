import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ExternalLink,
    Globe,
    Power,
    Save,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';
import {
    destroy,
    togglePublish,
    toggleStatus,
    update,
} from '@/routes/dashboard/stores';
import { home as storefrontHome } from '@/routes/storefront';

type StoreDetails = {
    ulid: string;
    name: string;
    slug: string;
    subdomain: string;
    status: string;
    is_published: boolean;
    orders_count: number;
    designs_count: number;
    landing_pages_count: number;
};

type StoreSettingsProps = {
    store: StoreDetails;
    canDelete: boolean;
};

export default function StoreSettings({
    store,
    canDelete,
}: StoreSettingsProps) {
    const form = useForm({
        name: store.name,
        subdomain: store.subdomain,
    });

    const deleteForm = useForm({});
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.patch(update(store.ulid).url, {
            preserveScroll: true,
        });
    };

    const handleTogglePublish = () => {
        router.patch(
            togglePublish(store.ulid).url,
            {},
            { preserveScroll: true },
        );
    };

    const handleToggleStatus = () => {
        router.patch(
            toggleStatus(store.ulid).url,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        deleteForm.delete(destroy(store.ulid).url);
    };

    const deleteErrors = deleteForm.errors as Record<
        string,
        string | undefined
    >;
    const isStoreDisabled = store.status === 'disabled';

    return (
        <>
            <Head title={`${store.name} · Store Settings`} />
            <div className="flex flex-1 flex-col gap-3">
                <PageHeader
                    title={`${store.name} · Store Settings`}
                    description="Configure this store's identity, public storefront visibility, operational status, and lifecycle."
                    actions={
                        <div className="flex items-center gap-2">
                            <StatusBadge
                                label={store.status}
                                tone={
                                    store.status === 'active'
                                        ? 'success'
                                        : 'neutral'
                                }
                            />
                            {store.is_published && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={
                                            storefrontHome(store.subdomain).url
                                        }
                                    >
                                        <ExternalLink className="me-1.5 size-3.5" />
                                        Visit Storefront
                                    </Link>
                                </Button>
                            )}
                        </div>
                    }
                />

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Store Identity Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="rounded border border-border bg-card p-5 lg:col-span-2"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Store Identity
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Update the public name and storefront URL slug for
                            this store.
                        </p>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="store-name">Store Name</Label>
                                <Input
                                    id="store-name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="store-subdomain">
                                    Subdomain
                                </Label>
                                <Input
                                    id="store-subdomain"
                                    dir="ltr"
                                    value={form.data.subdomain}
                                    onChange={(e) =>
                                        form.setData(
                                            'subdomain',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                                <p
                                    dir="ltr"
                                    className="text-xs text-muted-foreground"
                                >
                                    /s/{form.data.subdomain || store.subdomain}
                                </p>
                                <InputError message={form.errors.subdomain} />
                            </div>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <Button type="submit" disabled={form.processing}>
                                <Save className="me-1.5 size-4" />
                                {form.processing
                                    ? 'Saving...'
                                    : 'Save Store Settings'}
                            </Button>
                        </div>
                    </form>

                    {/* Store Summary & Quick Controls */}
                    <section className="rounded border border-border bg-card p-5">
                        <h2 className="text-sm font-semibold text-foreground">
                            Channel Status & Visibility
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Control whether customers can browse and place COD
                            orders on this storefront.
                        </p>

                        <div className="mt-4 grid grid-cols-3 gap-2 rounded border border-border bg-secondary/30 p-3 text-center">
                            <div>
                                <p className="text-[11px] text-muted-foreground">
                                    Orders
                                </p>
                                <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                                    {store.orders_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-muted-foreground">
                                    Designs
                                </p>
                                <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                                    {store.designs_count}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-muted-foreground">
                                    Pages
                                </p>
                                <p className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                                    {store.landing_pages_count}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-col gap-2.5">
                            <Button
                                type="button"
                                variant={
                                    store.is_published ? 'outline' : 'default'
                                }
                                onClick={handleTogglePublish}
                                disabled={store.status !== 'active'}
                                className="w-full justify-start"
                            >
                                <Globe className="me-2 size-4" />
                                {store.is_published
                                    ? 'Unpublish Storefront'
                                    : 'Publish Storefront'}
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleToggleStatus}
                                className="w-full justify-start"
                            >
                                <Power className="me-2 size-4" />
                                {store.status === 'active'
                                    ? 'Disable Store'
                                    : 'Enable Store'}
                            </Button>
                        </div>
                    </section>
                </div>

                {/* Danger Zone: Delete Store (strictly inside Store View Dashboard) */}
                {canDelete && (
                    <section className="rounded border border-destructive/40 bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="space-y-1">
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
                                    <AlertTriangle className="size-4" />
                                    Danger Zone · Delete Store
                                </h2>
                                <p className="max-w-2xl text-xs text-muted-foreground">
                                    Permanently delete{' '}
                                    <span className="font-medium text-foreground">
                                        {store.name}
                                    </span>{' '}
                                    and its storefront designs. Store deletion
                                    is only available here inside the store
                                    dashboard, not from the organization
                                    overview.
                                </p>
                            </div>

                            {!showDeleteConfirm && store.orders_count === 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                    {!isStoreDisabled && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={handleToggleStatus}
                                        >
                                            <Power className="me-1.5 size-4" />
                                            Disable Store First
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        disabled={!isStoreDisabled}
                                        onClick={() =>
                                            setShowDeleteConfirm(true)
                                        }
                                    >
                                        <Trash2 className="me-1.5 size-4" />
                                        Delete Store
                                    </Button>
                                </div>
                            )}
                        </div>

                        {!isStoreDisabled && store.orders_count === 0 && (
                            <p className="mt-4 rounded border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                                This store is currently active. Disable the
                                store first before permanently deleting it.
                            </p>
                        )}

                        {store.orders_count > 0 && (
                            <p className="mt-4 rounded border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
                                This store has{' '}
                                <span className="font-semibold text-foreground">
                                    {store.orders_count}
                                </span>{' '}
                                historical order
                                {store.orders_count === 1 ? '' : 's'} and cannot
                                be permanently deleted. Use{' '}
                                <span className="font-medium text-foreground">
                                    Disable Store
                                </span>{' '}
                                above to take it offline while preserving order
                                and COD financial records.
                            </p>
                        )}

                        {deleteErrors.delete && (
                            <InputError
                                message={deleteErrors.delete}
                                className="mt-3"
                            />
                        )}

                        {showDeleteConfirm &&
                            store.orders_count === 0 &&
                            isStoreDisabled && (
                                <form
                                    onSubmit={handleDelete}
                                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded border border-destructive/30 bg-destructive/5 p-4"
                                >
                                    <p className="text-xs text-foreground">
                                        Are you sure you want to permanently
                                        delete{' '}
                                        <span className="font-semibold">
                                            {store.name}
                                        </span>
                                        ? This action cannot be undone.
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setShowDeleteConfirm(false)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            variant="destructive"
                                            size="sm"
                                            disabled={deleteForm.processing}
                                        >
                                            <Trash2 className="me-1.5 size-4" />
                                            {deleteForm.processing
                                                ? 'Deleting...'
                                                : 'Confirm Delete'}
                                        </Button>
                                    </div>
                                </form>
                            )}
                    </section>
                )}
            </div>
        </>
    );
}

StoreSettings.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Store Settings', href: '#' },
    ],
};
