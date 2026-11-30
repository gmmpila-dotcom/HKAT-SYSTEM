import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

// Shows the message the server sends when a save fails because of a database problem
// (see app/Support/SafeWrite.php and app/Support/FriendlyErrors.php).
export default function DatabaseErrorBanner() {
    const { errors = {} } = usePage().props;
    const message = errors.database;
    const [hidden, setHidden] = useState(false);

    useEffect(() => setHidden(false), [message]);

    if (!message || hidden) return null;

    return (
        <div role="alert" className="mx-6 mt-4 flex items-start gap-3 rounded-2xl border-[1.5px] border-[#B03030] bg-[#FBE3E3] px-4 py-3 text-[#6B1B1B] sm:mx-8">
            <svg className="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.5" strokeLinecap="round" />
            </svg>
            <p className="flex-1 font-medium">{message}</p>
            <button type="button" onClick={() => setHidden(true)} className="rounded-lg px-2 text-lg leading-none hover:bg-white/60" aria-label="Dismiss message">
                ×
            </button>
        </div>
    );
}
