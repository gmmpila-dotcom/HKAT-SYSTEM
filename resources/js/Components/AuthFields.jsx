import { useState } from 'react';
import Icon from '@/Components/Icon';

// Form pieces shared by the sign-in pages.

const INPUT =
    'h-12 w-full rounded-xl border border-black/15 bg-white pl-14 text-[15px] text-[#1c1c1c] shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none transition ' +
    'placeholder:text-gray-400 hover:border-black/30 focus:border-[#006B6B] focus:ring-4 focus:ring-[#7FCFCF]/30 aria-[invalid=true]:border-red-600';

// Icon on the left of an input, with a thin line between it and the text.
function LeadingIcon({ name }) {
    return (
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5" aria-hidden="true">
            <Icon name={name} className="h-5 w-5 text-gray-500" />
            <span className="ml-3 h-5 w-px bg-black/15" />
        </span>
    );
}

// A labelled on/off switch (used for "Keep me signed in").
export function ToggleField({ id, checked, onChange, label, hint }) {
    return (
        <label htmlFor={id} className="flex min-h-[44px] cursor-pointer items-center gap-3">
            <span className="relative inline-flex shrink-0">
                <input id={id} type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
                <span className="h-7 w-12 rounded-full border border-black/15 bg-gray-200 transition peer-checked:border-[#006B6B] peer-checked:bg-[#006B6B] peer-focus-visible:ring-4 peer-focus-visible:ring-[#7FCFCF]/40" />
                <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
            <span className="leading-tight">
                <span className="block text-sm font-semibold text-[#1c1c1c]">{label}</span>
                {hint && <span className="block text-xs text-gray-500">{hint}</span>}
            </span>
        </label>
    );
}

export function FieldError({ id, message }) {
    if (!message) return null;
    return (
        <p id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm text-red-700">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            {message}
        </p>
    );
}

export function TextField({ id, label, icon, error, className = '', ...inputProps }) {
    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1 block text-sm font-semibold text-[#1c1c1c]">{label}</label>
            <div className="relative">
                <LeadingIcon name={icon} />
                <input
                    id={id}
                    name={id}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={INPUT + ' pr-4'}
                    {...inputProps}
                />
            </div>
            <FieldError id={`${id}-error`} message={error} />
        </div>
    );
}

// Rough strength guide for new passwords (the server still enforces the real rules).
function strength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { label: 'Weak', width: 'w-1/4', color: 'bg-red-500' };
    if (score === 2) return { label: 'Fair', width: 'w-2/4', color: 'bg-amber-500' };
    if (score === 3) return { label: 'Good', width: 'w-3/4', color: 'bg-[#8FB27A]' };
    return { label: 'Strong', width: 'w-full', color: 'bg-[#006B6B]' };
}

export function PasswordField({ id, label, value, onChange, error, autoComplete, showStrength = false, ...rest }) {
    const [visible, setVisible] = useState(false);
    const meter = showStrength && value ? strength(value) : null;

    return (
        <div>
            <label htmlFor={id} className="mb-1 block text-sm font-semibold text-[#1c1c1c]">{label}</label>
            <div className="relative">
                <LeadingIcon name="lock" />
                <input
                    id={id}
                    name={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    aria-invalid={error ? 'true' : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={INPUT + ' pr-12'}
                    {...rest}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    aria-pressed={visible}
                    className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[#555] transition-colors hover:bg-black/5 hover:text-[#1c1c1c]"
                >
                    <Icon name={visible ? 'eyeOff' : 'eye'} className="h-5 w-5" />
                </button>
            </div>
            {meter && (
                <div className="mt-1.5 flex items-center gap-3" aria-live="polite">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                        <div className={`h-full rounded-full transition-all ${meter.width} ${meter.color}`} />
                    </div>
                    <span className="w-14 text-right text-xs text-gray-600">{meter.label}</span>
                </div>
            )}
            <FieldError id={`${id}-error`} message={error} />
        </div>
    );
}

export function SubmitButton({ processing, children, busyLabel, className = '' }) {
    return (
        <button
            type="submit"
            disabled={processing}
            aria-busy={processing || undefined}
            className={
                'group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#0b8585] to-[#006B6B] px-8 text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(0,107,107,0.8)] transition ' +
                'hover:from-[#097777] hover:to-[#005555] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#7FCFCF]/50 disabled:cursor-not-allowed disabled:opacity-60 ' +
                className
            }
        >
            {processing && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
            {processing && busyLabel ? busyLabel : children}
            {!processing && <Icon name="arrowRight" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" strokeWidth={2.2} />}
        </button>
    );
}

export function StatusNote({ children }) {
    if (!children) return null;
    return (
        <p role="status" className="mb-5 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-sm font-medium text-green-800">
            <Icon name="checkCircle" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{children}</span>
        </p>
    );
}
