import { router } from '@inertiajs/react';
import { useState } from 'react';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';

// "Cancel booking" for a parent's own unpaid, pending session.
// Asks once before cancelling; the server checks the same rules again.
// A refusal is shown next to this button only, not next to every booking.
export default function CancelBooking({ sessionId, summary, className = '' }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const cancel = async () => {
        const yes = await confirmAction({
            title: 'Cancel this booking?',
            message: 'The tutor and the admin will be told, and it will be removed from your bill.',
            details: summary ? [['Session', summary]] : [],
            confirmLabel: 'Yes, cancel booking',
            cancelLabel: 'Keep it',
            danger: true,
        });
        if (!yes) return;

        setBusy(true);
        setError('');
        router.patch(route('parent.sessions.cancel', sessionId), {}, {
            preserveScroll: true,
            onError: (errors) => setError(errors.session || 'The booking couldn’t be cancelled. Please try again.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <span className={'inline-flex flex-wrap items-center gap-x-2 gap-y-1 ' + className}>
            <button
                type="button"
                onClick={cancel}
                disabled={busy}
                className="inline-flex min-h-[32px] items-center gap-1 text-sm font-medium text-[#B42318] underline-offset-2 hover:underline disabled:opacity-60"
            >
                <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.2} />
                {busy ? 'Cancelling...' : 'Cancel booking'}
            </button>
            {error && <span role="alert" className="text-sm text-[#B42318]">{error}</span>}
        </span>
    );
}
