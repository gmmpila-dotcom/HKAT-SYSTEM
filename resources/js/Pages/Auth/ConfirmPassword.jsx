import { Head, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import { PasswordField, SubmitButton } from '@/Components/AuthFields';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout title="Confirm your password" subtitle="This is a protected area. Please enter your password to continue.">
            <Head title="Confirm password" />

            <form onSubmit={submit} className="space-y-4" noValidate>
                <PasswordField
                    id="password"
                    label="Password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    autoComplete="current-password"
                    autoFocus
                />

                <SubmitButton processing={processing} busyLabel="Checking...">Confirm</SubmitButton>
            </form>
        </GuestLayout>
    );
}
