import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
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
import { edit, update } from '@/routes/organizations/settings';

type OrganizationSettingsProps = {
    organization: {
        ulid: string;
        name: string;
        slug: string;
        default_currency_code: string;
        default_locale: string;
        timezone: string;
        status: string;
    };
    canUpdate: boolean;
};

export default function OrganizationSettings({
    organization,
    canUpdate,
}: OrganizationSettingsProps) {
    const form = useForm({
        name: organization.name,
        slug: organization.slug,
        default_locale: organization.default_locale,
        timezone: organization.timezone,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.patch(update().url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Organization Settings" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Organization Settings"
                    description="Manage your tenant identity, default locale, and timezone."
                    actions={
                        <StatusBadge
                            label={organization.status}
                            tone={
                                organization.status === 'active'
                                    ? 'success'
                                    : 'destructive'
                            }
                        />
                    }
                />

                <form
                    onSubmit={handleSubmit}
                    className="max-w-xl space-y-5 rounded border border-border bg-card p-6"
                >
                    <div className="space-y-2">
                        <Label htmlFor="name">Organization Name</Label>
                        <Input
                            id="name"
                            value={form.data.name}
                            onChange={(e) =>
                                form.setData('name', e.target.value)
                            }
                            disabled={!canUpdate || form.processing}
                            required
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="slug">Slug</Label>
                        <Input
                            id="slug"
                            dir="ltr"
                            value={form.data.slug}
                            onChange={(e) =>
                                form.setData('slug', e.target.value)
                            }
                            disabled={!canUpdate || form.processing}
                            required
                        />
                        <InputError message={form.errors.slug} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="default_locale">
                                Default Locale
                            </Label>
                            <Select
                                value={form.data.default_locale}
                                onValueChange={(value) =>
                                    form.setData('default_locale', value)
                                }
                                disabled={!canUpdate || form.processing}
                            >
                                <SelectTrigger id="default_locale">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ar">العربية</SelectItem>
                                    <SelectItem value="fr">Français</SelectItem>
                                    <SelectItem value="en">English</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.default_locale} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="currency">Default Currency</Label>
                            <Input
                                id="currency"
                                dir="ltr"
                                value={organization.default_currency_code}
                                disabled
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="timezone">Timezone</Label>
                        <Input
                            id="timezone"
                            dir="ltr"
                            value={form.data.timezone}
                            onChange={(e) =>
                                form.setData('timezone', e.target.value)
                            }
                            disabled={!canUpdate || form.processing}
                            required
                        />
                        <InputError message={form.errors.timezone} />
                    </div>

                    {canUpdate && (
                        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </div>
                    )}
                </form>
            </div>
        </>
    );
}

OrganizationSettings.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Organization Settings', href: edit() },
    ],
};
