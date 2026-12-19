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
import { show as showDirectory } from '@/routes/directory';
import { home as storefrontHome } from '@/routes/storefront';

type StoreDirectoryProps = {
    store: {
        ulid: string;
        name: string;
        subdomain: string;
        is_published: boolean;
    };
    profile: {
        name: string;
        slug: string;
        tagline: string | null;
        description: string | null;
        business_category_id: number | null;
        wilaya_id: number | null;
        commune_id: number | null;
        phone: string | null;
        email: string | null;
        website_url: string | null;
        address_line: string | null;
        founded_year: number | null;
        team_size: string | null;
        business_type: string | null;
        social_links: {
            instagram: string;
            facebook: string;
            tiktok: string;
            whatsapp: string;
        };
        logo_url: string | null;
        cover_url: string | null;
        is_published: boolean;
        show_track_record: boolean;
        verification_status: string;
        is_verified: boolean;
    };
    categories: Array<{ id: number; label: string }>;
    wilayas: Array<{ id: number; label: string }>;
    communes: Array<{ id: number; wilaya_id: number; label: string }>;
};

const TEAM_SIZE_OPTIONS = [
    { value: '1-5', label: '1–5 employees' },
    { value: '6-20', label: '6–20 employees' },
    { value: '21-50', label: '21–50 employees' },
    { value: '50+', label: '50+ employees' },
];

const BUSINESS_TYPE_OPTIONS = [
    { value: 'retailer', label: 'Retailer' },
    { value: 'brand', label: 'Brand / D2C' },
    { value: 'wholesaler', label: 'Wholesaler / Distributor' },
    { value: 'manufacturer', label: 'Manufacturer' },
    { value: 'importer', label: 'Importer' },
    { value: 'service', label: 'Service Provider' },
];

export default function StoreDirectoryEdit({
    store,
    profile,
    categories,
    wilayas,
    communes,
}: StoreDirectoryProps) {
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
        commune_id: profile.commune_id ? String(profile.commune_id) : '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        website_url: profile.website_url ?? '',
        address_line: profile.address_line ?? '',
        founded_year: profile.founded_year ? String(profile.founded_year) : '',
        team_size: profile.team_size ?? '',
        business_type: profile.business_type ?? '',
        instagram: profile.social_links?.instagram ?? '',
        facebook: profile.social_links?.facebook ?? '',
        tiktok: profile.social_links?.tiktok ?? '',
        whatsapp: profile.social_links?.whatsapp ?? '',
        logo: null as File | null,
        cover: null as File | null,
        is_published: profile.is_published,
        show_track_record: profile.show_track_record,
    });

    const filteredCommunes = communes.filter(
        (c) => String(c.wilaya_id) === form.data.wilaya_id,
    );

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.transform((data) => ({
            _method: data._method,
            name: data.name,
            slug: data.slug,
            business_category_id: data.business_category_id
                ? Number(data.business_category_id)
                : null,
            wilaya_id: data.wilaya_id ? Number(data.wilaya_id) : null,
            commune_id: data.commune_id ? Number(data.commune_id) : null,
            tagline: data.tagline || null,
            description: data.description || null,
            phone: data.phone || null,
            email: data.email || null,
            website_url: data.website_url || null,
            address_line: data.address_line || null,
            founded_year: data.founded_year ? Number(data.founded_year) : null,
            team_size: data.team_size || null,
            business_type: data.business_type || null,
            social_links: {
                instagram: data.instagram || null,
                facebook: data.facebook || null,
                tiktok: data.tiktok || null,
                whatsapp: data.whatsapp || null,
            },
            logo: data.logo,
            cover: data.cover,
            is_published: data.is_published,
            show_track_record: data.show_track_record,
        }));
        form.post(`/dashboard/stores/${store.ulid}/directory`, {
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
            <Head title={`${store.name} — Directory Listing`} />
            <div className="flex flex-1 flex-col">
                <SettingsCard
                    title={`${store.name} — Directory Listing`}
                    description="Promote this store in the public Souknet Business Directory with its own branding, company scale, and verified track record."
                    headerAside={
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge
                                label={
                                    profile.is_verified
                                        ? 'Verified'
                                        : profile.verification_status
                                }
                                tone={
                                    profile.is_verified ? 'success' : 'neutral'
                                }
                            />
                            {profile.is_published && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={showDirectory(profile.slug)}>
                                        <ExternalLink className="me-1.5 size-3.5" />
                                        View Listing
                                    </Link>
                                </Button>
                            )}
                            {store.is_published && (
                                <Button variant="ghost" size="sm" asChild>
                                    <Link
                                        href={storefrontHome(store.subdomain)}
                                    >
                                        Open Storefront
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
                                {form.processing
                                    ? 'Saving...'
                                    : 'Save Store Listing'}
                            </Button>
                        </>
                    }
                >
                    <SettingsSection
                        title="Store identity"
                        description="Public name, directory slug, category, and location displayed in the Souknet Business Directory."
                    >
                        <div className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name">Listing Name</Label>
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
                                    <Label htmlFor="slug">Directory Slug</Label>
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

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="business_category_id">
                                        Category
                                    </Label>
                                    <Select
                                        value={form.data.business_category_id}
                                        onValueChange={(value) =>
                                            form.setData(
                                                'business_category_id',
                                                value,
                                            )
                                        }
                                    >
                                        <SelectTrigger id="business_category_id">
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
                                        onValueChange={(value) => {
                                            form.setData((prev) => ({
                                                ...prev,
                                                wilaya_id: value,
                                                commune_id: '',
                                            }));
                                        }}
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

                                <div className="space-y-1.5">
                                    <Label htmlFor="commune_id">Commune</Label>
                                    <Select
                                        value={form.data.commune_id}
                                        onValueChange={(value) =>
                                            form.setData('commune_id', value)
                                        }
                                        disabled={filteredCommunes.length === 0}
                                    >
                                        <SelectTrigger id="commune_id">
                                            <SelectValue placeholder="Select commune" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {filteredCommunes.map((c) => (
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
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="tagline">Tagline</Label>
                                <Input
                                    id="tagline"
                                    value={form.data.tagline}
                                    onChange={(e) =>
                                        form.setData('tagline', e.target.value)
                                    }
                                    placeholder="Short headline for your store listing"
                                />
                                <InputError message={form.errors.tagline} />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="description">Description</Label>
                                <textarea
                                    id="description"
                                    rows={4}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    placeholder="Describe your store, products, and delivery coverage..."
                                />
                                <InputError message={form.errors.description} />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Company & scale"
                        description="Optional details that help B2B partners and investors evaluate your business."
                    >
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="business_type">
                                    Business Type
                                </Label>
                                <Select
                                    value={form.data.business_type}
                                    onValueChange={(value) =>
                                        form.setData('business_type', value)
                                    }
                                >
                                    <SelectTrigger id="business_type">
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {BUSINESS_TYPE_OPTIONS.map((opt) => (
                                            <SelectItem
                                                key={opt.value}
                                                value={opt.value}
                                            >
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="team_size">Team Size</Label>
                                <Select
                                    value={form.data.team_size}
                                    onValueChange={(value) =>
                                        form.setData('team_size', value)
                                    }
                                >
                                    <SelectTrigger id="team_size">
                                        <SelectValue placeholder="Select range" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {TEAM_SIZE_OPTIONS.map((opt) => (
                                            <SelectItem
                                                key={opt.value}
                                                value={opt.value}
                                            >
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="founded_year">
                                    Founded Year
                                </Label>
                                <Input
                                    id="founded_year"
                                    type="number"
                                    min={1900}
                                    max={new Date().getFullYear()}
                                    dir="ltr"
                                    value={form.data.founded_year}
                                    onChange={(e) =>
                                        form.setData(
                                            'founded_year',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="2020"
                                />
                                <InputError
                                    message={form.errors.founded_year}
                                />
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Branding & media"
                        description="Logo and cover banner displayed on your store directory card."
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="logo">Logo (max 2MB)</Label>
                                {profile.logo_url && (
                                    <img
                                        src={profile.logo_url}
                                        alt={profile.name}
                                        className="mb-2 h-16 w-16 rounded border border-border object-cover"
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
                                    Cover Image (max 2MB)
                                </Label>
                                {profile.cover_url && (
                                    <img
                                        src={profile.cover_url}
                                        alt={profile.name}
                                        className="mb-2 h-16 w-full rounded border border-border object-cover"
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
                        title="Contact & social links"
                        description="Public contact channels, showroom address, and social profiles."
                    >
                        <div className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">Phone</Label>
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
                                        placeholder="0550 12 34 56"
                                    />
                                    <InputError message={form.errors.phone} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="email">Public Email</Label>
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
                                        placeholder="contact@store.dz"
                                    />
                                    <InputError message={form.errors.email} />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="website_url">
                                        Website / Storefront URL
                                    </Label>
                                    <Input
                                        id="website_url"
                                        type="url"
                                        dir="ltr"
                                        value={form.data.website_url}
                                        onChange={(e) =>
                                            form.setData(
                                                'website_url',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.website_url}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="address_line">
                                        Address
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
                                    <InputError
                                        message={form.errors.address_line}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="instagram">Instagram</Label>
                                    <Input
                                        id="instagram"
                                        dir="ltr"
                                        value={form.data.instagram}
                                        onChange={(e) =>
                                            form.setData(
                                                'instagram',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="https://instagram.com/..."
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="facebook">Facebook</Label>
                                    <Input
                                        id="facebook"
                                        dir="ltr"
                                        value={form.data.facebook}
                                        onChange={(e) =>
                                            form.setData(
                                                'facebook',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="https://facebook.com/..."
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="tiktok">TikTok</Label>
                                    <Input
                                        id="tiktok"
                                        dir="ltr"
                                        value={form.data.tiktok}
                                        onChange={(e) =>
                                            form.setData(
                                                'tiktok',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="https://tiktok.com/@..."
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="whatsapp">WhatsApp</Label>
                                    <Input
                                        id="whatsapp"
                                        dir="ltr"
                                        value={form.data.whatsapp}
                                        onChange={(e) =>
                                            form.setData(
                                                'whatsapp',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="+213 550 12 34 56"
                                    />
                                </div>
                            </div>
                        </div>
                    </SettingsSection>

                    <SettingsSection
                        title="Visibility & verified track record"
                        description="Control public visibility and whether Souknet displays your verified operational metrics."
                    >
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <Checkbox
                                    id="is_published"
                                    checked={form.data.is_published}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'is_published',
                                            Boolean(checked),
                                        )
                                    }
                                    className="mt-0.5"
                                />
                                <div className="space-y-0.5">
                                    <Label
                                        htmlFor="is_published"
                                        className="text-sm font-medium"
                                    >
                                        Publish this store to the Business
                                        Directory
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Shoppers can discover this store at{' '}
                                        <span dir="ltr" className="font-mono">
                                            /directory/{form.data.slug || '...'}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Checkbox
                                    id="show_track_record"
                                    checked={form.data.show_track_record}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'show_track_record',
                                            Boolean(checked),
                                        )
                                    }
                                    className="mt-0.5"
                                />
                                <div className="space-y-0.5">
                                    <Label
                                        htmlFor="show_track_record"
                                        className="text-sm font-medium"
                                    >
                                        Show Souknet Verified Track Record
                                    </Label>
                                    <p className="text-xs text-muted-foreground">
                                        Displays platform-verified operational
                                        signals (active since, orders fulfilled
                                        tier, and delivery success rate) to
                                        attract partners and investors.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <BadgeCheck className="size-4 text-primary" />
                                Verification badge is managed by Souknet
                                moderation.
                            </div>
                        </div>
                    </SettingsSection>
                </SettingsCard>
            </div>
        </>
    );
}
