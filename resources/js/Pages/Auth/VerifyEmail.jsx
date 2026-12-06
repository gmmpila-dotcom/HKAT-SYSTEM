import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import Icon from '@/Components/Icon';
import { StatusNote, SubmitButton } from '@/Components/AuthFields';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout title="Check your email" subtitle="We sent you a link to confirm your email address.">
            <Head title="Verify email" />

            <div className="mb-5 flex justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-black bg-[#EAF1D1]">
                    <Icon name="mail" className="h-8 w-8" />
                </span>
            </div>

            <p className="mb-5 text-sm leading-relaxed text-gray-700">
                Open the email and tap the link to finish setting up your account. If it isn&apos;t in your inbox,
                check your spam folder or send a new one.
            </p>

            <StatusNote>
                {status === 'verification-link-sent' && 'A new verification link has been sent to the email address you signed up with.'}
            </StatusNote>

            <form onSubmit={submit} className="space-y-3">
                <SubmitButton processing={processing} busyLabel="Sending...">Resend verification email</SubmitButton>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-gray-700 hover:bg-black/5"
                >
                    <Icon name="logout" className="h-4 w-4" />
                    Log out
                </Link>
            </form>
        </GuestLayout>
    );
}
