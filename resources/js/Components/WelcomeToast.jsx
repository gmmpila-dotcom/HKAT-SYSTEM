import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

// Small notice after signing up or logging in. Slides in at the top,
// fades out by itself after a few seconds, or closes with the ×.
export default function WelcomeToast() {
    const message = usePage().props.welcome;
    const [shown, setShown] = useState(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!message) return undefined;
        setShown(message);
        const show = setTimeout(() => setVisible(true), 30);
        const hide = setTimeout(() => setVisible(false), 4000);
        return () => { clearTimeout(show); clearTimeout(hide); };
    }, [message]);

    if (!shown) return null;

    return (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
            <div
                role="status"
                aria-live="polite"
                onTransitionEnd={() => { if (!visible) setShown(null); }}
                className={
                    'pointer-events-auto flex items-center gap-3 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-3 text-base shadow-lg transition duration-500 ease-out motion-reduce:transition-none ' +
                    (visible ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0')
                }
            >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#006B6B] text-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                </span>
                <span>{shown}</span>
                <button type="button" onClick={() => setVisible(false)} aria-label="Close" className="ml-1 rounded-full p-1 hover:bg-black/10">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
            </div>
        </div>
    );
}
