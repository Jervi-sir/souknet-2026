import { Head, Link, router } from '@inertiajs/react';
import { BadgeCheck, Building2, MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/souknet/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { PublicLayout } from '@/layouts/public-layout';
import { index, show } from '@/routes/directory';

type DirectoryIndexProps = {
    businesses: Array<{
        slug: string;
        name: string;
        tagline: string | null;
        category: string | null;
        wilaya: string | null;
        is_verified: boolean;
    }>;
    categories: Array<{ id: number; label: string }>;
    wilayas: Array<{ id: number; label: string }>;
    filters: { q: string; category: string; wilaya: string };
};

export default function BusinessDirectoryIndex({
    businesses,
    categories,
    wilayas,
    filters,
}: DirectoryIndexProps) {
    const [q, setQ] = useState(filters.q);
    const [category, setCategory] = useState(filters.category);
    const [wilaya, setWilaya] = useState(filters.wilaya);

    const applyFilters = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(
            index().url,
            {
                ...(q ? { q } : {}),
                ...(category && category !== 'all' ? { category } : {}),
                ...(wilaya && wilaya !== 'all' ? { wilaya } : {}),
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <PublicLayout>
            <Head title="Algerian Business Directory — Souknet" />
            <div className="space-y-8">
                <div className="space-y-2 border-b border-border pb-6">
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground">
                        Business Directory
                    </h1>
                    <p className="max-w-2xl text-sm text-muted-foreground">
                        Discover Algerian manufacturers, wholesalers, brands,
                        retailers, and service providers.
                    </p>
                </div>

                <form
                    onSubmit={applyFilters}
                    className="grid gap-3 rounded border border-border bg-card p-4 sm:grid-cols-4"
                >
                    <Input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search by business name..."
                    />
                    <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                            <SelectValue placeholder="All categories" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            {categories.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={wilaya} onValueChange={setWilaya}>
                        <SelectTrigger>
                            <SelectValue placeholder="All 58 wilayas" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All 58 wilayas</SelectItem>
                            {wilayas.map((w) => (
                                <SelectItem key={w.id} value={String(w.id)}>
                                    {w.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button type="submit">
                        <Search className="me-1.5 size-4" />
                        Filter
                    </Button>
                </form>

                {businesses.length === 0 ? (
                    <EmptyState
                        icon={Building2}
                        title="No matching businesses found"
                        description="Try broadening your search keywords, category, or wilaya filter."
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {businesses.map((biz) => (
                            <Link
                                key={biz.slug}
                                href={show(biz.slug).url}
                                className="flex flex-col justify-between rounded border border-border bg-card p-5 transition-colors hover:border-primary/50"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="truncate text-base font-semibold text-foreground">
                                            {biz.name}
                                        </h2>
                                        {biz.is_verified && (
                                            <BadgeCheck
                                                className="size-4 shrink-0 text-success"
                                                aria-label="Verified business"
                                            />
                                        )}
                                    </div>
                                    {biz.tagline && (
                                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                            {biz.tagline}
                                        </p>
                                    )}
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                                    {biz.category && (
                                        <span>{biz.category}</span>
                                    )}
                                    {biz.wilaya && (
                                        <span className="flex items-center gap-1">
                                            <MapPin className="size-3" />
                                            {biz.wilaya}
                                        </span>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}
