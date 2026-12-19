import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { login, register } from '@/routes/customer/auth';

type CustomerAuthProps = {
    status?: string;
    initialMode?: 'login' | 'register';
    prefill?: {
        name: string;
        phone: string;
        order_reference: string;
    } | null;
};

export default function CustomerAuth({
    status,
    initialMode = 'login',
    prefill = null,
}: CustomerAuthProps) {
    const [mode, setMode] = useState<'login' | 'register'>(initialMode);

    const loginForm = useForm({
        identifier: prefill?.phone ?? '',
        password: '',
        remember: false,
    });

    const registerForm = useForm({
        name: prefill?.name ?? '',
        phone: prefill?.phone ?? '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const handleLogin = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        loginForm.post(login().url, {
            onFinish: () => loginForm.reset('password'),
        });
    };

    const handleRegister = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        registerForm.post(register().url, {
            onFinish: () =>
                registerForm.reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <Head
                title={
                    mode === 'login'
                        ? 'Customer Sign In'
                        : 'Create Customer Account'
                }
            />

            <div className="flex flex-col gap-5">
                <div className="grid grid-cols-2 rounded-lg border border-border bg-secondary/40 p-1">
                    <button
                        type="button"
                        onClick={() => setMode('login')}
                        className={cn(
                            'rounded-md py-1.5 text-xs font-medium transition-colors',
                            mode === 'login'
                                ? 'bg-background text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Customer Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('register')}
                        className={cn(
                            'rounded-md py-1.5 text-xs font-medium transition-colors',
                            mode === 'register'
                                ? 'bg-background text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        Create Account
                    </button>
                </div>

                {status && (
                    <div className="rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        {status}
                    </div>
                )}

                {prefill?.order_reference && (
                    <div className="rounded border border-primary/25 bg-primary/5 px-3 py-2 text-center text-xs text-foreground">
                        Order{' '}
                        <span className="font-mono font-semibold">
                            {prefill.order_reference}
                        </span>{' '}
                        will be linked to your customer account.
                    </div>
                )}

                {mode === 'login' ? (
                    <form
                        onSubmit={handleLogin}
                        className="flex flex-col gap-5"
                    >
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-identifier">
                                    Phone number or Email
                                </Label>
                                <Input
                                    id="customer-identifier"
                                    type="text"
                                    required
                                    autoFocus
                                    value={loginForm.data.identifier}
                                    onChange={(e) =>
                                        loginForm.setData(
                                            'identifier',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="0550 12 34 56 or email@example.com"
                                />
                                <InputError
                                    message={loginForm.errors.identifier}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-login-password">
                                    Password
                                </Label>
                                <PasswordInput
                                    id="customer-login-password"
                                    required
                                    autoComplete="current-password"
                                    value={loginForm.data.password}
                                    onChange={(e) =>
                                        loginForm.setData(
                                            'password',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Password"
                                />
                                <InputError
                                    message={loginForm.errors.password}
                                />
                            </div>

                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="customer-remember"
                                    checked={loginForm.data.remember}
                                    onCheckedChange={(checked) =>
                                        loginForm.setData(
                                            'remember',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <Label
                                    htmlFor="customer-remember"
                                    className="text-xs font-normal"
                                >
                                    Remember me
                                </Label>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={loginForm.processing}
                        >
                            {loginForm.processing && <Spinner />}
                            Sign in to My Orders
                        </Button>
                    </form>
                ) : (
                    <form
                        onSubmit={handleRegister}
                        className="flex flex-col gap-5"
                    >
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-name">Full name</Label>
                                <Input
                                    id="customer-name"
                                    type="text"
                                    required
                                    autoFocus
                                    autoComplete="name"
                                    value={registerForm.data.name}
                                    onChange={(e) =>
                                        registerForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Karim Benali"
                                />
                                <InputError
                                    message={registerForm.errors.name}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-phone">
                                    Phone number (links your COD orders)
                                </Label>
                                <Input
                                    id="customer-phone"
                                    type="tel"
                                    dir="ltr"
                                    required
                                    value={registerForm.data.phone}
                                    onChange={(e) =>
                                        registerForm.setData(
                                            'phone',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="0550 12 34 56"
                                />
                                <InputError
                                    message={registerForm.errors.phone}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-register-email">
                                    Email address
                                </Label>
                                <Input
                                    id="customer-register-email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    value={registerForm.data.email}
                                    onChange={(e) =>
                                        registerForm.setData(
                                            'email',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="email@example.com"
                                />
                                <InputError
                                    message={registerForm.errors.email}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-register-password">
                                    Password
                                </Label>
                                <PasswordInput
                                    id="customer-register-password"
                                    required
                                    autoComplete="new-password"
                                    value={registerForm.data.password}
                                    onChange={(e) =>
                                        registerForm.setData(
                                            'password',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Password"
                                />
                                <InputError
                                    message={registerForm.errors.password}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="customer-register-password-confirm">
                                    Confirm password
                                </Label>
                                <PasswordInput
                                    id="customer-register-password-confirm"
                                    required
                                    autoComplete="new-password"
                                    value={
                                        registerForm.data.password_confirmation
                                    }
                                    onChange={(e) =>
                                        registerForm.setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Confirm password"
                                />
                                <InputError
                                    message={
                                        registerForm.errors
                                            .password_confirmation
                                    }
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={registerForm.processing}
                        >
                            {registerForm.processing && <Spinner />}
                            Create Customer Account
                        </Button>
                    </form>
                )}
            </div>
        </>
    );
}

CustomerAuth.layout = {
    title: 'Customer Portal',
    description:
        'Sign in with your phone or email to view your COD orders, track deliveries, and explore stores.',
};
