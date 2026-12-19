import { Head, useForm } from '@inertiajs/react';
import { Check, Headset, LifeBuoy, Users } from 'lucide-react';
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
import { login, register } from '@/routes/agent/auth';

type AgentAuthProps = {
    status?: string;
};

type AgentRoleChoice = 'confirmateur' | 'suivi' | 'both';

const ROLE_OPTIONS: Array<{
    value: AgentRoleChoice;
    title: string;
    subtitle: string;
    icon: typeof Headset;
}> = [
    {
        value: 'confirmateur',
        title: 'Confirmateur',
        subtitle: 'Order confirmation calls & queue',
        icon: Headset,
    },
    {
        value: 'suivi',
        title: 'Suivi',
        subtitle: 'Delivery follow-up & tracking cases',
        icon: LifeBuoy,
    },
    {
        value: 'both',
        title: 'Confirmateur + Suivi',
        subtitle: 'Access both confirmation & follow-up queues',
        icon: Users,
    },
];

export default function AgentAuth({ status }: AgentAuthProps) {
    const [mode, setMode] = useState<'login' | 'register'>('login');

    const loginForm = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const registerForm = useForm({
        name: '',
        email: '',
        role: 'confirmateur' as AgentRoleChoice,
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
                    mode === 'login' ? 'Agent Sign In' : 'Create Agent Account'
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
                        Agent Sign In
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
                        Create Agent
                    </button>
                </div>

                {status && (
                    <div className="rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        {status}
                    </div>
                )}

                {mode === 'login' ? (
                    <form
                        onSubmit={handleLogin}
                        className="flex flex-col gap-5"
                    >
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label htmlFor="agent-login-email">
                                    Email address
                                </Label>
                                <Input
                                    id="agent-login-email"
                                    type="email"
                                    required
                                    autoFocus
                                    autoComplete="email"
                                    value={loginForm.data.email}
                                    onChange={(e) =>
                                        loginForm.setData(
                                            'email',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="agent@example.com"
                                />
                                <InputError message={loginForm.errors.email} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="agent-login-password">
                                    Password
                                </Label>
                                <PasswordInput
                                    id="agent-login-password"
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
                                    id="agent-remember"
                                    checked={loginForm.data.remember}
                                    onCheckedChange={(checked) =>
                                        loginForm.setData(
                                            'remember',
                                            Boolean(checked),
                                        )
                                    }
                                />
                                <Label
                                    htmlFor="agent-remember"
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
                            Sign in to Agent Workspace
                        </Button>
                    </form>
                ) : (
                    <form
                        onSubmit={handleRegister}
                        className="flex flex-col gap-5"
                    >
                        <div className="grid gap-4">
                            <div className="grid gap-1.5">
                                <Label htmlFor="agent-name">Full name</Label>
                                <Input
                                    id="agent-name"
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
                                    placeholder="Yacine Brahimi"
                                />
                                <InputError
                                    message={registerForm.errors.name}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="agent-register-email">
                                    Email address
                                </Label>
                                <Input
                                    id="agent-register-email"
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
                                    placeholder="agent@example.com"
                                />
                                <InputError
                                    message={registerForm.errors.email}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>Agent Role</Label>
                                <div className="grid gap-2">
                                    {ROLE_OPTIONS.map((option) => {
                                        const Icon = option.icon;
                                        const isSelected =
                                            registerForm.data.role ===
                                            option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                onClick={() =>
                                                    registerForm.setData(
                                                        'role',
                                                        option.value,
                                                    )
                                                }
                                                className={cn(
                                                    'flex items-center justify-between gap-3 rounded-lg border p-3 text-start transition-colors',
                                                    isSelected
                                                        ? 'border-primary bg-primary/5'
                                                        : 'border-border hover:bg-secondary/40',
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className={cn(
                                                            'flex size-8 items-center justify-center rounded-md',
                                                            isSelected
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-secondary text-muted-foreground',
                                                        )}
                                                    >
                                                        <Icon className="size-4" />
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-semibold text-foreground">
                                                            {option.title}
                                                        </div>
                                                        <div className="text-[11px] text-muted-foreground">
                                                            {option.subtitle}
                                                        </div>
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <Check className="size-4 shrink-0 text-primary" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                                <InputError
                                    message={registerForm.errors.role}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="agent-register-password">
                                    Password
                                </Label>
                                <PasswordInput
                                    id="agent-register-password"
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
                                <Label htmlFor="agent-register-password-confirm">
                                    Confirm password
                                </Label>
                                <PasswordInput
                                    id="agent-register-password-confirm"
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
                            Create Agent Account
                        </Button>
                    </form>
                )}
            </div>
        </>
    );
}

AgentAuth.layout = {
    title: 'Agent Portal',
    description:
        'Sign in as an existing agent or create a Confirmateur / Suivi agent account.',
};
