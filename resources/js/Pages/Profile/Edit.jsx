import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import DeleteUserForm from './Partials/DeleteUserForm';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';

const INPUT = 'mt-1 block w-full rounded-2xl border border-black/40 bg-white px-4 py-3 text-base text-gray-900 placeholder-gray-400 focus:border-[#006B6B] focus:ring-[#006B6B] sm:text-lg';
const STRENGTH_COLORS = ['#E5E5E5', '#E57373', '#F2B84B', '#9BCB6B', '#3C9D5B'];
const STRENGTH_LABELS = ['Strength', 'Weak', 'Fair', 'Good', 'Strong'];

function Card({ title, description, icon, action, tone = 'bg-[#B3DFDF]', children }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className={'flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-black px-5 py-4 sm:px-8 ' + tone}>
                <div className="flex min-w-0 items-start gap-3">
                    {icon && <Icon name={icon} className="mt-1 h-5 w-5 shrink-0 text-[#006B6B]" />}
                    <div className="min-w-0">
                        <h2 className="font-display text-xl font-semibold text-gray-900 sm:text-2xl">{title}</h2>
                        {description && <p className="text-sm text-gray-700">{description}</p>}
                    </div>
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

function FieldError({ message }) {
    return message ? <p className="mt-1 text-sm text-red-700">{message}</p> : null;
}


function PasswordField({ id, label, value, onChange, placeholder, error, autoComplete }) {
    const [shown, setShown] = useState(false);

    return (
        <div>
            <label htmlFor={id} className="block font-medium text-gray-800">{label}</label>
            <div className="relative">
                <input
                    id={id}
                    type={shown ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    className={INPUT + ' pr-14'}
                />
                <button
                    type="button"
                    onClick={() => setShown((current) => !current)}
                    aria-label={shown ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-500 hover:text-gray-800"
                >
                    <Icon name={shown ? 'eyeOff' : 'eye'} className="h-6 w-6" />
                </button>
            </div>
            <FieldError message={error} />
        </div>
    );
}

function Strength({ password }) {
    const checks = [
        { label: 'At least 8 characters', ok: password.length >= 8 },
        { label: 'Upper and lowercase letters', ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
        { label: 'A number or symbol', ok: /[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password) },
    ];
    const passed = checks.filter((check) => check.ok).length;
    const score = password.length === 0 ? 0 : Math.min(4, passed + (password.length >= 12 && passed === 3 ? 1 : 0));

    return (
        <div>
            <div className="flex items-center gap-3">
                <div className="grid flex-1 grid-cols-4 gap-3">
                    {[1, 2, 3, 4].map((segment) => (
                        <span
                            key={segment}
                            className="h-2 rounded-full"
                            style={{ backgroundColor: segment <= score ? STRENGTH_COLORS[score] : STRENGTH_COLORS[0] }}
                        />
                    ))}
                </div>
                <span className="w-20 text-right text-sm text-gray-600">{STRENGTH_LABELS[score]}</span>
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-gray-700">
                {checks.map((check) => (
                    <li key={check.label} className="flex items-center gap-2">
                        <span className={'flex h-6 w-6 items-center justify-center rounded-full ' + (check.ok ? 'bg-[#CDEBC8] text-[#2E7D32]' : 'bg-[#E5E5E5] text-[#9A9A9A]')}>
                            <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
                        </span>
                        <span className="sr-only">{check.ok ? 'Done: ' : 'Not yet: '}</span>
                        {check.label}
                    </li>
                ))}
            </ul>
        </div>
    );
}
function ProfileCard({ mustVerifyEmail, status }) {
    const user = usePage().props.auth.user;
    const { data, setData, patch, errors, processing, recentlySuccessful } = useForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
    });

    const submit = (event) => {
        event.preventDefault();
        patch(route('profile.update'), { preserveScroll: true });
    };

    return (
        <Card title="Profile info" description="Your name and how the studio can reach you" icon="person">
            <form id="profile-form" onSubmit={submit} className="grid grid-cols-1 gap-5 px-5 py-6 sm:px-8 md:grid-cols-2">
                <div>
                    <label htmlFor="name" className="block font-medium text-gray-800">Full name</label>
                    <input id="name" type="text" required autoComplete="name" className={INPUT} value={data.name} onChange={(e) => setData('name', e.target.value)} />
                    <FieldError message={errors.name} />
                </div>
                <div>
                    <label htmlFor="email" className="block font-medium text-gray-800">Email address</label>
                    <input id="email" type="email" required autoComplete="username" className={INPUT} value={data.email} onChange={(e) => setData('email', e.target.value)} />
                    <FieldError message={errors.email} />
                </div>
                <div>
                    <label htmlFor="phone" className="block font-medium text-gray-800">Mobile number</label>
                    <input id="phone" type="tel" autoComplete="tel" placeholder="+63 917 000 0000" className={INPUT} value={data.phone} onChange={(e) => setData('phone', e.target.value)} />
                    <FieldError message={errors.phone} />
                </div>
                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="md:col-span-2">
                        <p className="text-gray-800">
                            Your email address is unverified.{' '}
                            <Link href={route('verification.send')} method="post" as="button" className="underline">
                                Click here to re-send the verification email.
                            </Link>
                        </p>
                        {status === 'verification-link-sent' && (
                            <p className="mt-2 text-green-700">A new verification link has been sent to your email address.</p>
                        )}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                    <Button type="submit" busy={processing} busyLabel="Saving...">Save changes</Button>
                    {recentlySuccessful && (
                        <span className="inline-flex items-center gap-1.5 text-[#006B6B]" role="status">
                            <Icon name="checkCircle" className="h-5 w-5" /> Saved
                        </span>
                    )}
                </div>
            </form>
        </Card>
    );
}

function PasswordCard() {
    const { data, setData, put, errors, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event) => {
        event.preventDefault();
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (formErrors) => {
                if (formErrors.password) reset('password', 'password_confirmation');
                if (formErrors.current_password) reset('current_password');
            },
        });
    };

    return (
        <Card title="Change password" description="Enter your current password, then choose a new one." icon="lock">
            <form onSubmit={submit} className="space-y-5 px-5 py-6 sm:px-8">
                <PasswordField
                    id="current_password"
                    label="Current password"
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    value={data.current_password}
                    onChange={(e) => setData('current_password', e.target.value)}
                    error={errors.current_password}
                />
                <PasswordField
                    id="password"
                    label="New password"
                    placeholder="Create a new password"
                    autoComplete="new-password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                />
                <Strength password={data.password} />
                <PasswordField
                    id="password_confirmation"
                    label="Confirm new password"
                    placeholder="Re-enter the new password"
                    autoComplete="new-password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    error={errors.password_confirmation}
                />
                <div className="flex flex-wrap items-center gap-4">
                    <Button type="submit" busy={processing} busyLabel="Saving...">Save new password</Button>
                    {recentlySuccessful && (
                        <span className="inline-flex items-center gap-1.5 text-[#006B6B]" role="status">
                            <Icon name="checkCircle" className="h-5 w-5" /> Password updated
                        </span>
                    )}
                </div>
            </form>
        </Card>
    );
}

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Account settings</h1>
                    <p className="text-gray-700">Your details, password and account</p>
                </div>
            }
        >
            <Head title="Account settings" />

            <div className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <ProfileCard mustVerifyEmail={mustVerifyEmail} status={status} />
                <PasswordCard />
                <DeleteUserForm />
            </div>
        </AuthenticatedLayout>
    );
}