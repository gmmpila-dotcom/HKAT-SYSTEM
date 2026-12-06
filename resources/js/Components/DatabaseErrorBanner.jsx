import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Icon from '@/Components/Icon';

// Shows the message the server sends when a save fails because of a database problem
// (see app/Support/SafeWrite.php and app/Support/FriendlyErrors.php).
export default function DatabaseErrorBanner() {
    const { errors = {} } = usePage().props;
    const message = errors.database;
    const [hidden, setHidden] = useState(false);

    useEffect(() => setHidden(false), [message]);

    if (!message || hidden) return null;

    return (
        <div role="alert" className="mx-4 mt-4 flex items-start gap-3 rounded-2xl border-[1.5px] border-[#B03030] bg-[#FBE3E3] px-4 py-3 text-[#6B1B1B] sm:mx-8">
            <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
            <p className="flex-1 font-medium">{message}</p>
            <button type="button" onClick={() => setHidden(true)} className="shrink-0 rounded-lg p-1.5 hover:bg-white/60" aria-label="Dismiss message">
                <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
            </button>
        </div>
    );
}
