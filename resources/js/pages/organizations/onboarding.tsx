import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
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
import AuthLayout from '@/layouts/auth-layout';
import { store } from '@/routes/organizations';

export default function OrganizationOnboarding() {
    const form = useForm({
        name: '',
        slug: '',
        default_currency_code: 'DZD',
        default_locale: 'ar',
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post(store().url);
    };

    return (
        <AuthLayout
            title="Create your organization"
            description="Set up your business workspace on Souknet. You can add stores, products, confirmation teams, and delivery accounts next."
        >
            <Head title="Create Organization" />
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Business Name</Label>
                    <Input
                        id="name"
                        name="name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        placeholder="e.g. Atlas Commerce DZ"
                        required
                        autoFocus
                    />
                    <InputError message={form.errors.name} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="slug">Workspace Slug (optional)</Label>
                    <Input
                        id="slug"
                        name="slug"
                        dir="ltr"
                        value={form.data.slug}
                        onChange={(e) => form.setData('slug', e.target.value)}
                        placeholder="atlas-commerce-dz"
                    />
                    <InputError message={form.errors.slug} />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="default_locale">Default Language</Label>
                    <Select
                        value={form.data.default_locale}
                        onValueChange={(value) =>
                            form.setData('default_locale', value)
                        }
                    >
                        <SelectTrigger id="default_locale">
                            <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ar">العربية (Arabic)</SelectItem>
                            <SelectItem value="fr">
                                Français (French)
                            </SelectItem>
                            <SelectItem value="en">English</SelectItem>
                        </SelectContent>
                    </Select>
                    <InputError message={form.errors.default_locale} />
                </div>

                <Button
                    type="submit"
                    className="w-full"
                    disabled={form.processing}
                >
                    {form.processing
                        ? 'Creating organization...'
                        : 'Create Organization'}
                </Button>
            </form>
        </AuthLayout>
    );
}
