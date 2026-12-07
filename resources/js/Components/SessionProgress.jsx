import { router, usePage } from '@inertiajs/react';
import { confirmAction } from '@/Components/ConfirmDialog';

function clock(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function SessionProgress({ session }) {
    const role = usePage().props.auth && usePage().props.auth.user ? usePage().props.auth.user.role : '';
    if (!session || !['confirmed', 'completed'].includes(session.status)) return null;

    const done = session.status === 'completed' || Boolean(session.ended_at);
    const started = Boolean(session.started_at);

    // Parents only need to hear about a session once it has started.
    if (role === 'parent' && !done && !started) return null;

    const date = String(session.session_date).slice(0, 10);
    const startMs = new Date(date + 'T' + String(session.start_time).slice(0, 5) + ':00+08:00').getTime();
    const now = Date.now();
    const sameDay = date === new Date(now + 8 * 3600000).toISOString().slice(0, 10);
    const canStart = sameDay && now >= startMs - 15 * 60000;

    const send = (name) => {
        router.post(route(name, session.id), {}, {
            preserveScroll: true,
            onError: (e) => window.alert(Object.values(e)[0] || 'Could not update the session.'),
        });
    };

    const badge = done
        ? { text: 'Completed' + (session.ended_at ? ' ' + clock(session.ended_at) : ''), cls: 'bg-[#BFEBC4]' }
        : started
            ? { text: 'In progress since ' + clock(session.started_at), cls: 'bg-[#B3DFDF]' }
            : { text: 'Not started', cls: 'bg-gray-200' };

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-600">{badge.text}</span>
            {role === 'tutor' && !done && !started && (
                <button type="button" disabled={!canStart} title={canStart ? '' : 'Opens 15 minutes before the start time'} onClick={() => send('sessions.start')} className="rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-3 py-0.5 text-xs hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40">Start session</button>
            )}
            {role === 'tutor' && !done && started && (
                <button type="button" onClick={async () => {
                    const yes = await confirmAction({
                        title: 'End this session?',
                        message: 'It will be marked as completed, and the parent will be asked for a review.',
                        confirmLabel: 'Yes, end session',
                        danger: true,
                    });
                    if (yes) send('sessions.finish');
                }} className="rounded-full border-[1.5px] border-red-700 bg-white px-3 py-0.5 text-xs text-red-700 hover:opacity-80">End session</button>
            )}
        </span>
    );
}