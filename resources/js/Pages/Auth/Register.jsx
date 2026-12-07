import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '@/Layouts/GuestLayout';
import TermsModal from '@/Components/TermsModal';
import { FieldError, PasswordField, SubmitButton, TextField } from '@/Components/AuthFields';

// Parent sign-up. Tutor accounts are created by the studio.
export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        terms: false,
    });
    const [termsTab, setTermsTab] = useState(null); // null (closed), 'terms' or 'privacy'

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout
            title="Create your parent account"
            subtitle="Free to join. Book lessons and follow your child's progress."
            footer={
                <>
                    Already have an account?{' '}
                    <Link href={route('login')} className="font-semibold text-[#006B6B] underline-offset-4 hover:underline">
                        Log in
                    </Link>
                </>
            }
        >
            <Head title="Sign up" />

            <form onSubmit={submit} className="space-y-4" noValidate>
                <TextField
                    id="name"
                    label="Full name"
                    icon="person"
                    type="text"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    autoComplete="name"
                    placeholder="Juan Dela Cruz"
                    autoFocus
                    error={errors.name}
                />

                <TextField
                    id="email"
                    label="Email"
                    icon="mail"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    autoComplete="username"
                    placeholder="you@example.com"
                    error={errors.email}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <PasswordField
                    id="password"
                    label="Password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    autoComplete="new-password"
                    showStrength
                />

                <PasswordField
                    id="password_confirmation"
                    label="Confirm password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    error={errors.password_confirmation}
                    autoComplete="new-password"
                />
                </div>

                <div>
                    <div className="flex items-start gap-3 rounded-xl border border-black/10 bg-white px-3.5 py-3">
                        <input
                            id="terms"
                            type="checkbox"
                            checked={data.terms}
                            onChange={(e) => setData('terms', e.target.checked)}
                            aria-describedby={errors.terms ? 'terms-error' : undefined}
                            className="mt-0.5 h-5 w-5 shrink-0 rounded border-black/70 text-[#006B6B] focus:ring-[#006B6B]"
                        />
                        <label htmlFor="terms" className="text-[13px] leading-relaxed">
                            I am the parent or legal guardian, I am 18 or older, and I agree to the{' '}
                            <button type="button" onClick={() => setTermsTab('terms')} className="font-semibold text-[#006B6B] underline">Terms and Conditions</button>
                            {' '}and{' '}
                            <button type="button" onClick={() => setTermsTab('privacy')} className="font-semibold text-[#006B6B] underline">Privacy Notice</button>.
                        </label>
                    </div>
                    <FieldError id="terms-error" message={errors.terms} />
                </div>

                <SubmitButton processing={processing} busyLabel="Creating account...">Create account</SubmitButton>
            </form>

            <TermsModal
                show={termsTab !== null}
                tab={termsTab || 'terms'}
                onTab={setTermsTab}
                onClose={() => setTermsTab(null)}
                onAgree={() => { setData('terms', true); setTermsTab(null); }}
            />
        </GuestLayout>
    );
}
