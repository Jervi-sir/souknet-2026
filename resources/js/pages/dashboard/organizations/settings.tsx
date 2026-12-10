import { Head, useForm } from '@inertiajs/react';
import { Building2, Lock } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo } from 'react';
import InputError from '@/components/input-error';
import {
    SettingsCard,
    SettingsSection,
} from '@/components/souknet/settings-layout';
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
import { cn } from '@/lib/utils';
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
        logo_url: string | null;
    };
    canUpdate: boolean;
};

const TIMEZONE_OPTIONS = [
    { value: 'Africa/Algiers', label: 'Africa/Algiers (UTC+01:00)' },
    { value: 'Africa/Tunis', label: 'Africa/Tunis (UTC+01:00)' },
    { value: 'Africa/Casablanca', label: 'Africa/Casablanca (UTC+01:00)' },
    { value: 'Europe/Paris', label: 'Europe/Paris (UTC+01:00)' },
    { value: 'UTC', label: 'UTC (UTC+00:00)' },
];

export default function OrganizationSettings({
    organization,
    canUpdate,
}: OrganizationSettingsProps) {
    const form = useForm({
        name: organization.name,
        slug: organization.slug,
        default_locale: organization.default_locale,
        timezone: organization.timezone,
        logo: null as File | null,
        remove_logo: false,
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

    const displayedLogoUrl =
        localLogoPreview ??
        (form.data.remove_logo ? null : organization.logo_url);

    const timezoneOptions = useMemo(() => {
        if (TIMEZONE_OPTIONS.some((tz) => tz.value === organization.timezone)) {
            return TIMEZONE_OPTIONS;
        }
        return [
            { value: organization.timezone, label: organization.timezone },
            ...TIMEZONE_OPTIONS,
        ];
    }, [organization.timezone]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        form.transform(() => ({
            _method: 'PATCH',
            name: form.data.name,
            slug: form.data.slug,
            default_locale: form.data.default_locale,
            timezone: form.data.timezone,
            logo: form.data.logo,
            remove_logo: form.data.remove_logo ? '1' : '0',
        }));

        form.post(update().url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.setData('logo', null);
                form.setData('remove_logo', false);
            },
        });
    };

    const handleDiscard = () => {
        form.reset();
        form.clearErrors();
    };

    const isActive = organization.status === 'active';

    return (
        <>
            <Head title="Organization settings" />
            <div className="flex flex-1 flex-col">
                <SettingsCard
                    title="Organization settings"
                    description="Manage your organization's identity and preferences."
                    headerAside={
                        <span
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium capitalize',
                                isActive
                                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-destructive/12 text-destructive',
                            )}
                        >
                            <span
                                className={cn(
                                    'size-1.5 rounded-full',
                                    isActive
                                        ? 'bg-emerald-600 dark:bg-emerald-400'
                                        : 'bg-destructive',
                                )}
                                aria-hidden="true"
                            />
                            {organization.status}
                        </span>
                    }
                    onSubmit={handleSubmit}
                    footer={
                        canUpdate ? (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleDiscard}
                                    disabled={!form.isDirty || form.processing}
                                >
                                    Discard changes
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    {form.processing
                                        ? 'Saving...'
                                        : 'Save changes'}
                                </Button>
                            </>
                        ) : undefined
                    }
                >
                    <SettingsSection
                        title="Organization identity"
                        description="Basic information used to identify your organization across the platform."
                    >
                        <div className="space-y-5">
                            <div className="flex items-center gap-4">
                                <label
                                    htmlFor="organization-logo"
                                    className={cn(
                                        'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary text-primary-foreground transition-opacity',
                                        canUpdate &&
                                            'cursor-pointer hover:opacity-90',
                                    )}
                                >
                                    {displayedLogoUrl ? (
                                        <img
                                            src={displayedLogoUrl}
                                            alt={organization.name}
                                            className="size-full object-cover"
                                        />
                                    ) : (
                                        <Building2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    )}
                                </label>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-foreground">
                                        Organization logo
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3">
                                        {canUpdate ? (
                                            <label
                                                htmlFor="organization-logo"
                                                className="cursor-pointer text-xs text-muted-foreground hover:text-foreground hover:underline"
                                            >
                                                Upload or replace your logo
                                            </label>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                Organization visual mark
                                            </span>
                                        )}
                                        {canUpdate && displayedLogoUrl && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    form.setData('logo', null);
                                                    form.setData(
                                                        'remove_logo',
                                                        true,
                                                    );
                                                }}
                                                className="text-xs text-destructive hover:underline"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    <input
                                        id="organization-logo"
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        disabled={!canUpdate || form.processing}
                                        onChange={(e) => {
                                            const file =
                                                e.target.files?.[0] ?? null;
                                            form.setData('logo', file);
                                            if (file) {
                                                form.setData(
                                                    'remove_logo',
                                                    false,
                                                );
                                            }
                                        }}
                                    />
                                    <InputError message={form.errors.logo} />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="name"
                                    className="text-xs font-medium text-muted-foreground"
                                >
                                    Organization name
                                </Label>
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

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="slug"
                                    className="text-xs font-medium text-muted-foreground"
                                >
                                    Organization slug
                                </Label>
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
                                <p className="text-xs text-muted-foreground">
                                    Unique identifier for your organization.
                                </p>
                                <InputError message={form.errors.slug} />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Regional preferences"
                        description="Configure default language, currency and time settings for your organization."
                    >
                        <div className="space-y-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="default_locale"
                                        className="text-xs font-medium text-muted-foreground"
                                    >
                                        Default language
                                    </Label>
                                    <Select
                                        value={form.data.default_locale}
                                        onValueChange={(value) =>
                                            form.setData(
                                                'default_locale',
                                                value,
                                            )
                                        }
                                        disabled={!canUpdate || form.processing}
                                    >
                                        <SelectTrigger
                                            id="default_locale"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ar">
                                                العربية
                                            </SelectItem>
                                            <SelectItem value="fr">
                                                Français
                                            </SelectItem>
                                            <SelectItem value="en">
                                                English
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.default_locale}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="currency"
                                        className="text-xs font-medium text-muted-foreground"
                                    >
                                        Default currency
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="currency"
                                            dir="ltr"
                                            value={
                                                organization.default_currency_code
                                            }
                                            disabled
                                            className="pe-9"
                                        />
                                        <Lock
                                            className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="timezone"
                                    className="text-xs font-medium text-muted-foreground"
                                >
                                    Timezone
                                </Label>
                                <Select
                                    value={form.data.timezone}
                                    onValueChange={(value) =>
                                        form.setData('timezone', value)
                                    }
                                    disabled={!canUpdate || form.processing}
                                >
                                    <SelectTrigger
                                        id="timezone"
                                        dir="ltr"
                                        className="w-full"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {timezoneOptions.map((tz) => (
                                            <SelectItem
                                                key={tz.value}
                                                value={tz.value}
                                            >
                                                {tz.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.timezone} />
                            </div>
                        </div>
                    </SettingsSection>
                </SettingsCard>
            </div>
        </>
    );
}

OrganizationSettings.layout = {
    breadcrumbs: [
        { title: 'Organization', href: edit() },
        { title: 'Organization settings', href: edit() },
    ],
};
