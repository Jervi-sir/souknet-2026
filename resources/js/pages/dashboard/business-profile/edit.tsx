import { Head, Link, useForm } from '@inertiajs/react';
import { BadgeCheck, ExternalLink } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/souknet/page-header';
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
        form.put(upsert().url, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Public Business Profile" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Public Business Profile"
                    description="Publish your organization in the Souknet Business Directory independently of having an e-commerce storefront."
                    actions={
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
                />

                <form
                    onSubmit={handleSubmit}
                    className="max-w-2xl space-y-5 rounded border border-border bg-card p-6"
                >
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">Public Business Name</Label>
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
                            <Label htmlFor="slug">Directory URL Slug</Label>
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
                                    form.setData('business_category_id', v)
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

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="phone">Public Phone</Label>
                            <Input
                                id="phone"
                                dir="ltr"
                                value={form.data.phone}
                                onChange={(e) =>
                                    form.setData('phone', e.target.value)
                                }
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="email">Public Contact Email</Label>
                            <Input
                                id="email"
                                type="email"
                                dir="ltr"
                                value={form.data.email}
                                onChange={(e) =>
                                    form.setData('email', e.target.value)
                                }
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="address_line">Physical Address</Label>
                        <Input
                            id="address_line"
                            value={form.data.address_line}
                            onChange={(e) =>
                                form.setData('address_line', e.target.value)
                            }
                        />
                    </div>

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
                                    Private operational data is never exposed.
                                </p>
                            </div>
                        </div>
                        {profile.is_verified && (
                            <BadgeCheck className="size-5 text-success" />
                        )}
                    </div>

                    <div className="flex justify-end border-t border-border pt-4">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Saving...' : 'Save Profile'}
                        </Button>
                    </div>
                </form>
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
