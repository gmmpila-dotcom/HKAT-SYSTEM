import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';

/**
 * Happy Kid Arts and Tutorials — Login
 * Drop this in resources/js/Pages/Auth/Login.jsx (replaces Breeze's default)
 *
 * Assumes standard Laravel Breeze conventions: route('login'), route('register'),
 * route('password.request'), and that Breeze's LoginController passes
 * `status` and `canResetPassword` props. If your project customized any of
 * that, tell me and I'll adjust.
 *
 * No "Login as" role dropdown, per your note — role is presumably resolved
 * server-side from the account itself.
 */

function Logo({ className = 'h-16 w-16' }) {
    const petals = 10;
    return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
            {Array.from({ length: petals }).map((_, i) => (
                <ellipse
                    key={i}
                    cx="50"
                    cy="22"
                    rx="10"
                    ry="20"
                    fill={'hsl(' + (360 / petals) * i + ', 75%, 58%)'}
                    transform={'rotate(' + (360 / petals) * i + ' 50 50)'}
                />
            ))}
            <circle cx="50" cy="50" r="18" fill="#FFD23F" />
            <circle cx="43" cy="47" r="2.2" fill="#2b2b2b" />
            <circle cx="57" cy="47" r="2.2" fill="#2b2b2b" />
            <path d="M42 55 Q50 62 58 55" stroke="#2b2b2b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
    );
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12Z" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 3l18 18" strokeLinecap="round" />
      <path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c7 0 10.5 7 10.5 7a13.4 13.4 0 0 1-3.1 3.9M6.6 6.6C3.4 8.6 1.5 12 1.5 12s3.5 7 10.5 7a10.6 10.6 0 0 0 4.2-.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" strokeLinecap="round" />
    </svg>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block font-display font-semibold text-sm mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="w-full rounded-lg border border-black/70 px-4 py-2.5 pr-11 outline-none focus:border-[#7FCFCF] focus:ring-2 focus:ring-[#7FCFCF]/40 transition-colors"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-[#555] hover:text-[#1c1c1c] transition-colors"
        >
          <EyeIcon open={visible} />
        </button>
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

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
    <div className="min-h-screen bg-[#FBF4DC] flex flex-col items-center justify-center px-6 py-12 font-body">
      <Head title="Log in" />

      <div className="flex items-center gap-3 mb-8">
        <Logo />
        <div className="font-display leading-tight">
          <p className="text-xl font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Happy Kid Arts and Tutorials</p>
        </div>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl border border-black/10 shadow-sm p-8">
        {status && (
          <p className="mb-4 text-sm font-medium text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            {status}
          </p>
        )}

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block font-display font-semibold text-sm mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={data.email}
              onChange={(e) => setData('email', e.target.value)}
              autoComplete="username"
              autoFocus
              className="w-full rounded-lg border border-black/70 px-4 py-2.5 outline-none focus:border-[#7FCFCF] focus:ring-2 focus:ring-[#7FCFCF]/40 transition-colors"
            />
            {errors.email && <p className="mt-1.5 text-sm text-red-600">{errors.email}</p>}
          </div>

          <PasswordField
            id="password"
            label="Password"
            value={data.password}
            onChange={(e) => setData('password', e.target.value)}
            error={errors.password}
            autoComplete="current-password"
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={data.remember}
                onChange={(e) => setData('remember', e.target.checked)}
                className="rounded border-black/40 text-[#7FCFCF] focus:ring-[#7FCFCF]"
              />
              Remember me
            </label>

            {canResetPassword && (
              <Link href={route('password.request')} className="inline-flex min-h-[32px] items-center text-sm text-[#006B6B] hover:underline">
                Forgot password?
              </Link>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={processing}
              className="rounded-full bg-[#A9D9D9] hover:bg-[#93cbcb] disabled:opacity-60 border border-black/80 px-8 py-2.5 font-display font-bold tracking-wide text-sm transition-colors"
            >
              LOG IN
            </button>
          </div>
                            <p className="pt-2 text-center text-sm">
                        Don't have an account?{' '}
                        <Link href={route('register')} className="inline-flex min-h-[32px] items-center font-semibold text-[#006B6B] hover:underline">
                            Sign up
                        </Link>
                    </p>
                </form>
      </div>

      <style>{`
        .font-display { font-family: 'Playfair Display', Georgia, serif; }
        .font-body { font-family: 'Lora', Georgia, serif; }
      `}</style>
    </div>
  );
}
