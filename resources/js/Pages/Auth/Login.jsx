import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { PasswordField, StatusNote, SubmitButton, TextField, ToggleField } from '@/Components/AuthFields';

// Log in. The account's role decides which dashboard opens afterward.
export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout
            title="Welcome back"
            subtitle="Use your email and password. Your account opens your own dashboard: parent, tutor or admin."
            note="Secure access to HKAT"
            footer={
                <>
                    Don&apos;t have an account?{' '}
                    <Link href={route('register')} className="font-semibold text-[#006B6B] underline-offset-4 hover:underline">
                        Sign up for free
                    </Link>
                </>
            }
        >
            <Head title="Log in" />

            <StatusNote>{status}</StatusNote>

            <form onSubmit={submit} className="space-y-4" noValidate>
                <TextField
                    id="email"
                    label="Email"
                    icon="mail"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    autoComplete="username"
                    placeholder="you@example.com"
                    autoFocus
                    error={errors.email}
                />

                <PasswordField
                    id="password"
                    label="Password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    autoComplete="current-password"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <ToggleField
                        id="remember"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        label="Keep me signed in"
                        hint="Not on a shared computer"
                    />

                    {canResetPassword && (
                        <Link href={route('password.request')} className="inline-flex min-h-[40px] items-center text-sm font-semibold text-[#006B6B] underline underline-offset-4 hover:text-[#005555]">
                            Forgot password?
                        </Link>
                    )}
                </div>

                <SubmitButton processing={processing} busyLabel="Logging in...">Log in</SubmitButton>
            </form>
        </GuestLayout>
    );
}
