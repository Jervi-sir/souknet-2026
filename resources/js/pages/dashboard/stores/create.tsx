import { Head, Link, useForm } from '@inertiajs/react';
import { Plus, Store, Upload } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo } from 'react';
import InputError from '@/components/input-error';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { create, index, store } from '@/routes/dashboard/stores';
import { edit as orgSettingsEdit } from '@/routes/organizations/settings';

export default function StoreCreate() {
    const form = useForm({
        name: '',
        subdomain: '',
        description: '',
        support_phone: '',
        is_published: true,
        logo: null as File | null,
    });

    const localLogoPreview = useMemo(() => {
        if (!form.data.logo) {
            return null;
        }
        return URL.createObjectURL(form.data.logo);
    }, [form.data.logo]);

    useEffect(() => {
        return () => {
            if (localLogoPreview) {
                URL.revokeObjectURL(localLogoPreview);
            }
        };
    }, [localLogoPreview]);

    const handleNameChange = (value: string) => {
        const previousAutoSlug = form.data.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        form.setData('name', value);
        if (
            form.data.subdomain === '' ||
            form.data.subdomain === previousAutoSlug
        ) {
            const nextSlug = value
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '');
            form.setData('subdomain', nextSlug);
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        form.transform(() => ({
            name: form.data.name,
            subdomain: form.data.subdomain,
            description: form.data.description || null,
            support_phone: form.data.support_phone || null,
            is_published: form.data.is_published ? '1' : '0',
            logo: form.data.logo,
        }));

        form.post(store().url, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const formErrors = form.errors as Record<string, string | undefined>;

    return (
        <>
            <Head title="Create Store" />
            <div className="flex flex-1 flex-col ">
                <SettingsCard
                    title="Create store"
                    description="Launch a new storefront sales channel with its own logo, subdomain, and order pipeline."
                    backHref={index().url}
                    backLabel="Back to Stores"
                    onSubmit={handleSubmit}
                    footer={
                        <>
                            <Button asChild variant="outline">
                                <Link href={index().url}>Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                <Plus className="me-1.5 size-4" />
                                {form.processing
                                    ? 'Creating...'
                                    : 'Create store'}
                            </Button>
                        </>
                    }
                >
                    <SettingsSection
                        title="Store identity"
                        description="Logo, display name, subdomain URL, and short bio shown to shoppers."
                    >
                        <div className="space-y-5">
                            <div className="flex items-center gap-4">
                                <label
                                    htmlFor="store-logo"
                                    className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded border border-border bg-secondary/40 text-muted-foreground transition-colors hover:bg-secondary"
                                >
                                    {localLogoPreview ? (
                                        <img
                                            src={localLogoPreview}
                                            alt={form.data.name || 'Store logo'}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <Store className="size-6 opacity-60" />
                                    )}
                                </label>
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-foreground">
                                        Store logo
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <label
                                            htmlFor="store-logo"
                                            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                                        >
                                            <Upload className="size-3.5" />
                                            {localLogoPreview
                                                ? 'Replace logo'
                                                : 'Upload logo (max 2MB)'}
                                        </label>
                                        {localLogoPreview && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    form.setData('logo', null)
                                                }
                                                className="text-xs text-destructive hover:underline"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        id="store-logo"
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) =>
                                            form.setData(
                                                'logo',
                                                e.target.files?.[0] ?? null,
                                            )
                                        }
                                    />
                                    <InputError message={formErrors.logo} />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name">Store Name</Label>
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            handleNameChange(e.target.value)
                                        }
                                        placeholder="e.g. Atlas Main Store"
                                        required
                                    />
                                    <InputError message={formErrors.name} />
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
                                    <p
                                        dir="ltr"
                                        className="text-xs text-muted-foreground"
                                    >
                                        /s/{form.data.subdomain || 'your-store'}
                                    </p>
                                    <InputError
                                        message={formErrors.subdomain}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="description">
                                    Store Description (optional)
                                </Label>
                                <textarea
                                    id="description"
                                    rows={3}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Describe what this store sells, delivery coverage, or return policy..."
                                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                                />
                                <InputError message={formErrors.description} />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Support & launch visibility"
                        description="Customer support phone number and whether the storefront goes live immediately after creation."
                    >
                        <div className="space-y-4">
                            <div className="max-w-sm space-y-1.5">
                                <Label htmlFor="support_phone">
                                    Support Phone (optional)
                                </Label>
                                <Input
                                    id="support_phone"
                                    dir="ltr"
                                    value={form.data.support_phone}
                                    onChange={(e) =>
                                        form.setData(
                                            'support_phone',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="0550 12 34 56"
                                />
                                <InputError
                                    message={formErrors.support_phone}
                                />
                            </div>

                            <label className="flex cursor-pointer items-start gap-3 rounded border border-border bg-secondary/30 p-3.5">
                                <Checkbox
                                    checked={form.data.is_published}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'is_published',
                                            checked === true,
                                        )
                                    }
                                    className="mt-0.5"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-sm font-medium text-foreground">
                                        Publish storefront immediately
                                    </span>
                                    <p className="text-xs text-muted-foreground">
                                        Make{' '}
                                        <span dir="ltr" className="font-medium">
                                            /s/
                                            {form.data.subdomain ||
                                                'your-store'}
                                        </span>{' '}
                                        accessible to shoppers right away. You
                                        can unpublish anytime in Store Settings.
                                    </p>
                                </div>
                            </label>
                        </div>
                    </SettingsSection>
                </SettingsCard>
            </div>
        </>
    );
}

StoreCreate.layout = {
    breadcrumbs: [
        { title: 'Organization', href: orgSettingsEdit() },
        { title: 'Stores', href: index() },
        { title: 'Create Store', href: create() },
    ],
};
