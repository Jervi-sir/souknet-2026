import { Head, Link, useForm } from '@inertiajs/react';
import { BadgeCheck, ExternalLink } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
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
import { edit, upsert } from '@/routes/dashboard/business-profile';
import { show as showDirectory } from '@/routes/directory';

type BusinessProfileEditProps = {
    profile: {
        name: string;
        slug: string;
        tagline: string | null;
        description: string | null;
        business_category_id: number | null;
        wilaya_id: number | null;
        phone: string | null;
        email: string | null;
        website_url: string | null;
        address_line: string | null;
        logo_url: string | null;
        cover_url: string | null;
        is_published: boolean;
        verification_status: string;
        is_verified: boolean;
    };
    categories: Array<{ id: number; label: string }>;
    wilayas: Array<{ id: number; label: string }>;
};

export default function BusinessProfileEdit({
    profile,
    categories,
    wilayas,
}: BusinessProfileEditProps) {
    const form = useForm({
        _method: 'put' as const,
        name: profile.name,
        slug: profile.slug,
        tagline: profile.tagline ?? '',
        description: profile.description ?? '',
        business_category_id: profile.business_category_id
            ? String(profile.business_category_id)
            : '',
        wilaya_id: profile.wilaya_id ? String(profile.wilaya_id) : '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        website_url: profile.website_url ?? '',
        address_line: profile.address_line ?? '',
        logo: null as File | null,
        cover: null as File | null,
        is_published: profile.is_published,
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            business_category_id: data.business_category_id
                ? Number(data.business_category_id)
                : null,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
            tagline: data.tagline || null,
            description: data.description || null,
            phone: data.phone || null,
            email: data.email || null,
            website_url: data.website_url || null,
            address_line: data.address_line || null,
        }));
        form.post(upsert().url, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const handleDiscard = () => {
        form.reset();
        form.clearErrors();
    };

    return (
        <>
            <Head title="Public Business Profile" />
            <div className="flex flex-1 flex-col">
                <SettingsCard
                    title="Public Business Profile"
                    description="Publish your organization in the Souknet Business Directory independently of having an e-commerce storefront."
                    headerAside={
                        <div className="flex items-center gap-2">
                            {profile.is_verified && (
                                <StatusBadge label="Verified" tone="success" />
                            )}
                            {profile.is_published && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={showDirectory(profile.slug).url}
                                    >
                                        <ExternalLink className="me-1.5 size-3.5" />
                                        View Public Page
                                    </Link>
                                </Button>
                            )}
                        </div>
                    }
                    onSubmit={handleSubmit}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleDiscard}
                                disabled={!form.isDirty || form.processing}
                            >
                                Discard changes
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing ? 'Saving...' : 'Save Profile'}
                            </Button>
                        </>
                    }
                >
                    <SettingsSection
                        title="Business identity"
                        description="Public name, directory slug, category, and wilaya displayed in the Souknet Business Directory."
                    >
                        <div className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name">
                                        Public Business Name
                                    </Label>
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="slug">
                                        Directory URL Slug
                                    </Label>
                                    <Input
                                        id="slug"
                                        dir="ltr"
                                        value={form.data.slug}
                                        onChange={(e) =>
                                            form.setData('slug', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.slug} />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="tagline">Tagline</Label>
                                <Input
                                    id="tagline"
                                    value={form.data.tagline}
                                    onChange={(e) =>
                                        form.setData('tagline', e.target.value)
                                    }
                                    placeholder="Wholesale leather manufacturer in Algiers"
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="business_category_id">
                                        Category
                                    </Label>
                                    <Select
                                        value={form.data.business_category_id}
                                        onValueChange={(v) =>
                                            form.setData(
                                                'business_category_id',
                                                v,
                                            )
                                        }
                                    >
                                        <SelectTrigger
                                            id="business_category_id"
                                            className="w-full"
                                        >
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((c) => (
                                                <SelectItem
                                                    key={c.id}
                                                    value={String(c.id)}
                                                >
                                                    {c.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="wilaya_id">Wilaya</Label>
                                    <Select
                                        value={form.data.wilaya_id}
                                        onValueChange={(v) =>
                                            form.setData('wilaya_id', v)
                                        }
                                    >
                                        <SelectTrigger id="wilaya_id">
                                            <SelectValue placeholder="Select wilaya" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {wilayas.map((w) => (
                                                <SelectItem
                                                    key={w.id}
                                                    value={String(w.id)}
                                                >
                                                    {w.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Contact & location"
                        description="Public contact details shown to customers and partners browsing your listing."
                    >
                        <div className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Public Phone</Label>
                                    <Input
                                        id="phone"
                                        dir="ltr"
                                        value={form.data.phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="email">
                                        Public Contact Email
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        dir="ltr"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="address_line">
                                    Physical Address
                                </Label>
                                <Input
                                    id="address_line"
                                    value={form.data.address_line}
                                    onChange={(e) =>
                                        form.setData(
                                            'address_line',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Branding & media"
                        description="Logo and cover banner displayed on your public business profile page."
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="logo">
                                    Logo Image (max 2MB)
                                </Label>
                                {profile.logo_url && (
                                    <img
                                        src={profile.logo_url}
                                        alt={profile.name}
                                        className="mb-2 size-12 rounded border border-border object-cover"
                                    />
                                )}
                                <Input
                                    id="logo"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                        form.setData(
                                            'logo',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <InputError message={form.errors.logo} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="cover">
                                    Cover Banner (max 2MB)
                                </Label>
                                {profile.cover_url && (
                                    <img
                                        src={profile.cover_url}
                                        alt={`${profile.name} cover`}
                                        className="mb-2 h-12 w-full rounded border border-border object-cover"
                                    />
                                )}
                                <Input
                                    id="cover"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                        form.setData(
                                            'cover',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <InputError message={form.errors.cover} />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Directory visibility"
                        description="Control whether your organization appears in the public Souknet Business Directory."
                    >
                        <div className="flex items-center justify-between rounded border border-border bg-secondary/40 p-4">
                            <div className="flex items-center gap-3">
                                <Checkbox
                                    id="is_published"
                                    checked={form.data.is_published}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'is_published',
                                            checked === true,
                                        )
                                    }
                                />
                                <div>
                                    <Label
                                        htmlFor="is_published"
                                        className="cursor-pointer font-medium"
                                    >
                                        Publish in Souknet Business Directory
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Private operational data is never
                                        exposed.
                                    </p>
                                </div>
                            </div>
                            {profile.is_verified && (
                                <BadgeCheck className="size-5 text-success" />
                            )}
                        </div>
                    </SettingsSection>
                </SettingsCard>
            </div>
        </>
    );
}

BusinessProfileEdit.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Business Profile', href: edit() },
    ],
};
