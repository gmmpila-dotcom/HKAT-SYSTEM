import { router, usePage } from '@inertiajs/react';
import { useState } from 'react';

// "Cancel booking" for a parent's own unpaid, pending session.
// Asks once before cancelling; the server checks the same rules again.
export default function CancelBooking({ sessionId, className = '' }) {
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const error = usePage().props.errors?.session;

    const cancel = () => {
        setBusy(true);
        router.patch(route('parent.sessions.cancel', sessionId), {}, {
            preserveScroll: true,
            onFinish: () => { setBusy(false); setAsking(false); },
        });
    };

    if (!asking) {
        return (
            <span className={className}>
                <button type="button" onClick={() => setAsking(true)} className="text-sm text-red-800 underline hover:text-red-900">
                    Cancel booking
                </button>
                {error && <span className="ml-2 text-sm text-red-700">{error}</span>}
            </span>
        );
    }

    return (
        <span className={'inline-flex flex-wrap items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-sm ' + className}>
            <span>Cancel this booking?</span>
            <button type="button" disabled={busy} onClick={cancel} className="rounded-full border border-red-800 bg-red-700 px-3 py-0.5 text-white hover:bg-red-800 disabled:opacity-60">
                {busy ? 'Cancelling...' : 'Yes, cancel'}
            </button>
            <button type="button" disabled={busy} onClick={() => setAsking(false)} className="rounded-full border border-black bg-white px-3 py-0.5 hover:bg-gray-50">
                Keep it
            </button>
        </span>
    );
}
