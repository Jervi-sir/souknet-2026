export type Locale = 'ar' | 'fr' | 'en';
export type TextDirection = 'rtl' | 'ltr';

export type OrganizationSummary = {
    ulid: string;
    name: string;
    slug: string;
    role: string;
    role_label: string;
};

export type ActiveOrganization = {
    ulid: string;
    name: string;
    slug: string;
    default_currency_code: string;
    default_locale: Locale;
    role: string | null;
    role_label: string | null;
};

export type StoreSummary = {
    ulid: string;
    name: string;
    subdomain: string;
    is_published: boolean;
};

export type TenancyState = {
    currentOrganization: ActiveOrganization | null;
    organizations: OrganizationSummary[];
    currentStore: StoreSummary | null;
    stores: StoreSummary[];
};

export type NotificationItem = {
    id: string;
    category: string;
    title: string;
    message: string;
    action_url: string | null;
    read_at: string | null;
    created_at: string | null;
};

export type NotificationState = {
    unread_count: number;
    items: NotificationItem[];
};
