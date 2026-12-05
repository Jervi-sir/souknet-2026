import { Head, Link, router, useForm } from '@inertiajs/react';
import { ExternalLink, Globe, Plus, Power, Store } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dashboard } from '@/routes';
import {
    index,
    store,
    togglePublish,
    toggleStatus,
} from '@/routes/dashboard/stores';
import { home as storefrontHome } from '@/routes/storefront';

type StoreRow = {
    ulid: string;
    name: string;
    slug: string;
    subdomain: string;
    status: string;
    is_published: boolean;
};

type StoresIndexProps = {
    stores: StoreRow[];
    canCreate: boolean;
};

export default function StoresIndex({ stores, canCreate }: StoresIndexProps) {
    const form = useForm({
        name: '',
        subdomain: '',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(store().url, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    const handleToggle = (ulid: string) => {
        router.patch(toggleStatus(ulid).url, {}, { preserveScroll: true });
    };

    const handleTogglePublish = (ulid: string) => {
        router.patch(togglePublish(ulid).url, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Stores" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Stores"
                    description="Sales channels owned by your organization. Disabling a store preserves all historical orders."
                />

                {canCreate && (
                    <form
                        onSubmit={handleSubmit}
                        className="rounded border border-border bg-card p-5"
                    >
                        <h2 className="text-sm font-semibold text-foreground">
                            Create Store Channel
                        </h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="name">Store Name</Label>
                                <Input
                                    id="name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Atlas Main Store"
                                    required
                                />
                                <InputError message={form.errors.name} />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="subdomain">Subdomain</Label>
                                <Input
                                    id="subdomain"
                                    dir="ltr"
                                    value={form.data.subdomain}
                                    onChange={(e) =>
                                        form.setData(
                                            'subdomain',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="atlas-shop"
                                    required
                                />
                                <InputError message={form.errors.subdomain} />
                            </div>
                            <div className="flex items-end">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="w-full sm:w-auto"
                                >
                                    <Plus className="me-1.5 size-4" />
                                    {form.processing
                                        ? 'Creating...'
                                        : 'Create Store'}
                                </Button>
                            </div>
                        </div>
                    </form>
                )}

                {stores.length === 0 ? (
                    <EmptyState
                        icon={Store}
                        title="No stores yet"
                        description="Stores are optional sales channels. You can still process manual or external orders without creating a storefront."
                    />
                ) : (
                    <div className="overflow-x-auto rounded border border-border bg-card">
                        <table className="w-full border-collapse text-start text-sm">
                            <thead>
                                <tr className="border-b border-border bg-secondary/50 text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3 text-start">
                                        Store
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Subdomain
                                    </th>
                                    <th className="px-4 py-3 text-start">
                                        Status
                                    </th>
                                    <th className="px-4 py-3 text-end">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {stores.map((item) => (
                                    <tr key={item.ulid}>
                                        <td className="px-4 py-3 font-medium text-foreground">
                                            {item.name}
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-muted-foreground"
                                        >
                                            {item.subdomain}.souknet.dz
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={item.status}
                                                tone={
                                                    item.status === 'active'
                                                        ? 'success'
                                                        : 'neutral'
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-end">
                                            <div className="inline-flex items-center gap-2">
                                                {item.is_published && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={
                                                                storefrontHome(
                                                                    item.subdomain,
                                                                ).url
                                                            }
                                                        >
                                                            <ExternalLink className="me-1.5 size-3.5" />
                                                            Visit
                                                        </Link>
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleTogglePublish(
                                                            item.ulid,
                                                        )
                                                    }
                                                    disabled={
                                                        item.status !== 'active'
                                                    }
                                                >
                                                    <Globe className="me-1.5 size-3.5" />
                                                    {item.is_published
                                                        ? 'Unpublish'
                                                        : 'Publish'}
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleToggle(item.ulid)
                                                    }
                                                >
                                                    <Power className="me-1.5 size-3.5" />
                                                    {item.status === 'active'
                                                        ? 'Disable'
                                                        : 'Enable'}
                                                </Button>
                                            </div>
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

StoresIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Stores', href: index() },
    ],
};
