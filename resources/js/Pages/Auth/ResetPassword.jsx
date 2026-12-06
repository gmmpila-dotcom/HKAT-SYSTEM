import { Head, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { PasswordField, SubmitButton, TextField } from '@/Components/AuthFields';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout title="Choose a new password" subtitle="Pick something you haven't used before.">
            <Head title="Reset password" />

            <form onSubmit={submit} className="space-y-4" noValidate>
                <TextField
                    id="email"
                    label="Email"
                    icon="mail"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    autoComplete="username"
                    error={errors.email}
                />

                <PasswordField
                    id="password"
                    label="New password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    autoComplete="new-password"
                    autoFocus
                    showStrength
                />

                <PasswordField
                    id="password_confirmation"
                    label="Confirm new password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    error={errors.password_confirmation}
                    autoComplete="new-password"
                />

                <SubmitButton processing={processing} busyLabel="Saving...">Reset password</SubmitButton>
            </form>
        </GuestLayout>
    );
}
