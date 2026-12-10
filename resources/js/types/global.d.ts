import type { Auth } from '@/types/auth';
import type {
    Locale,
    NotificationState,
    TenancyState,
    TextDirection,
} from '@/types/tenancy';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            isLocal?: boolean;
            locale: Locale;
            dir: TextDirection;
            auth: Auth;
            tenancy: TenancyState;
            notifications: NotificationState;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
