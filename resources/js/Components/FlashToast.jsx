import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Icon from '@/Components/Icon';

// Friendly words for the short status keys controllers flash after an action.
const STATUS_TEXT = {
    'tutor-added': 'Tutor added.',
    'tutor-updated': 'Tutor details saved.',
    'tutor-removed': 'Tutor removed.',
    'rates-saved': 'Rates saved.',
    'rates-reset': 'Rates reset to the standard rates.',
    'profile-updated': 'Profile saved.',
    'portfolio-updated': 'Portfolio updated.',
    'wrap-up-saved': 'Session notes saved.',
    'session-started': 'Session started.',
    'session-reassigned': 'Tutor assigned to the session.',
    'session-confirmed': 'Session confirmed.',
    'session-completed': 'Session marked as completed.',
    'session-cancelled': 'Session cancelled.',
    'session-booked': 'Session booked. Pay for it in Billing to reserve the slot.',
    'review-submitted': 'Thank you! Your review was sent.',
    'photo-removed': 'Photo removed.',
    'payout-recorded': 'Payout recorded.',
    'payment-refunded': 'Payment refunded.',
    'payment-marked-paid': 'Payment marked as paid.',
    'cash-recorded': 'Cash payment recorded.',
    'credential-added': 'Credential added.',
    'credential-updated': 'Credential updated.',
    'credential-removed': 'Credential removed.',
    'conversation-archived': 'Conversation archived.',
    'conversation-unarchived': 'Conversation moved back to your inbox.',
    'child-added': 'Child added.',
    'child-updated': 'Child details saved.',
    'child-removed': 'Child removed.',
    'booking-cancelled': 'Booking cancelled.',
    'availability-updated': 'Availability saved.',
    'availability-saved': 'Availability saved.',
    'password-updated': 'Password changed.',
};

// Pages that already show one of these errors themselves.
const PAGE_SHOWS_ERROR = {
    session: ['Admin/Dashboard'],
    payment: ['Parent/Billing/Index'],
};

function statusText(status) {
    if (!status) return null;
    if (STATUS_TEXT[status]) return STATUS_TEXT[status];
    // Some controllers already flash a full sentence.
    return /\s/.test(status) ? status : null;
}

// Small notice at the top of the screen after signing in, after an action
// succeeds ("Session confirmed."), or when an action is refused
// ("The class room opens 15 minutes before the start time.").
export default function FlashToast() {
    const page = usePage();
    const { welcome, flash, errors = {} } = page.props;
    const [toast, setToast] = useState(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let next = null;
        // (errors.database has its own banner: DatabaseErrorBanner.)
        const generalError = ['session', 'payment'].find(
            (key) => errors[key] && !(PAGE_SHOWS_ERROR[key] ?? []).includes(page.component),
        );

        if (generalError) {
            next = { tone: 'error', text: errors[generalError] };
        } else if (welcome) {
            next = { tone: 'ok', text: welcome };
        } else if (flash?.status && !page.props.status) {
            // A page that receives `status` as its own prop shows it itself.
            const text = statusText(flash.status);
            if (text) next = { tone: 'ok', text };
        }

        if (!next) return undefined;
        setToast(next);
        const show = setTimeout(() => setVisible(true), 30);
        const hide = setTimeout(() => setVisible(false), next.tone === 'error' ? 7000 : 4000);
        return () => { clearTimeout(show); clearTimeout(hide); };
        // `flash` and `errors` are new objects on every server response, so the
        // same message shows again if the same action happens twice.
    }, [welcome, flash, errors]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!toast) return null;
    const isError = toast.tone === 'error';

    return (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
            <div
                role={isError ? 'alert' : 'status'}
                aria-live={isError ? 'assertive' : 'polite'}
                onTransitionEnd={() => { if (!visible) setToast(null); }}
                className={
                    'pointer-events-auto flex max-w-lg items-center gap-3 rounded-2xl border-[1.5px] border-black px-4 py-3 text-sm shadow-lg transition duration-500 ease-out motion-reduce:transition-none sm:px-5 sm:text-base ' +
                    (isError ? 'bg-red-50 ' : 'bg-[#EAF1D1] ') +
                    (visible ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0')
                }
            >
                <span className={'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ' + (isError ? 'bg-[#B42318]' : 'bg-[#006B6B]')}>
                    <Icon name={isError ? 'alert' : 'check'} className="h-4 w-4" strokeWidth={2.4} />
                </span>
                <span>{toast.text}</span>
                <button type="button" onClick={() => setVisible(false)} aria-label="Close" className="ml-1 shrink-0 rounded-full p-1.5 hover:bg-black/10">
                    <Icon name="close" className="h-4 w-4" strokeWidth={2.4} />
                </button>
            </div>
        </div>
    );
}
