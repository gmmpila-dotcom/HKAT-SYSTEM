import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { StatusNote, SubmitButton, TextField } from '@/Components/AuthFields';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout
            title="Forgot your password?"
            subtitle="Enter the email you signed up with and we'll send you a link to choose a new one."
            footer={
                <Link href={route('login')} className="font-semibold text-[#006B6B] underline-offset-4 hover:underline">
                    Back to log in
                </Link>
            }
        >
            <Head title="Forgot password" />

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

                <SubmitButton processing={processing} busyLabel="Sending link...">Email reset link</SubmitButton>
            </form>
        </GuestLayout>
    );
}
