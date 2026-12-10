import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, ExternalLink, Plus, Store } from 'lucide-react';
import { EmptyState } from '@/components/souknet/empty-state';
import { PageHeader } from '@/components/souknet/page-header';
import { StatusBadge } from '@/components/souknet/status-badge';
import { Button } from '@/components/ui/button';
import {
    create,
    index,
    switchMethod as switchStore,
} from '@/routes/dashboard/stores';
import { edit as orgSettingsEdit } from '@/routes/organizations/settings';
import { home as storefrontHome } from '@/routes/storefront';

type StoreRow = {
    ulid: string;
    name: string;
    slug: string;
    subdomain: string;
    logo_url: string | null;
    status: string;
    is_published: boolean;
};

type StoresIndexProps = {
    stores: StoreRow[];
    canCreate: boolean;
};

export default function StoresIndex({ stores, canCreate }: StoresIndexProps) {
    const handleOpenStore = (ulid: string) => {
        router.post(switchStore().url, {
            store_ulid: ulid,
            enter_store: true,
        });
    };

    return (
        <>
            <Head title="Organization Stores" />
            <div className="flex flex-1 flex-col gap-4 ">
                <PageHeader
                    title="Organization Stores"
                    description="View and manage stores owned by this organization. Open a store to access its dashboard, storefront, or settings."
                    actions={
                        canCreate ? (
                            <Button asChild size="sm">
                                <Link href={create().url}>
                                    <Plus className="me-1.5 size-4" />
                                    Add Store
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                {stores.length === 0 ? (
                    <EmptyState
                        icon={Store}
                        title="No stores yet"
                        description="Create your first store channel to launch a storefront and manage store-scoped orders."
                        action={
                            canCreate ? (
                                <Button asChild size="sm">
                                    <Link href={create().url}>
                                        <Plus className="me-1.5 size-4" />
                                        Create Store
                                    </Link>
                                </Button>
                            ) : undefined
                        }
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
                                    <th className="px-4 py-3 text-start">
                                        Storefront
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
                                            <div className="inline-flex items-center gap-3">
                                                {item.logo_url ? (
                                                    <img
                                                        src={item.logo_url}
                                                        alt={item.name}
                                                        className="size-8 shrink-0 rounded border border-border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex size-8 shrink-0 items-center justify-center rounded border border-border bg-secondary/50 text-muted-foreground">
                                                        <Store className="size-4" />
                                                    </div>
                                                )}
                                                <span>{item.name}</span>
                                            </div>
                                        </td>
                                        <td
                                            dir="ltr"
                                            className="px-4 py-3 text-muted-foreground"
                                        >
                                            /s/{item.subdomain}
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
                                        <td className="px-4 py-3">
                                            <StatusBadge
                                                label={
                                                    item.is_published
                                                        ? 'published'
                                                        : 'unpublished'
                                                }
                                                tone={
                                                    item.is_published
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
                                                    type="button"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleOpenStore(
                                                            item.ulid,
                                                        )
                                                    }
                                                >
                                                    Open Store
                                                    <ArrowRight className="ms-1.5 size-3.5" />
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
        { title: 'Organization', href: orgSettingsEdit() },
        { title: 'Stores', href: index() },
    ],
};
