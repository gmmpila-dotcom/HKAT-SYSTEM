import { Link } from '@inertiajs/react';
import Icon from '@/Components/Icon';

function clock(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
}

// "Join" for an online session. The room opens 15 minutes before the start
// time; until then the button is greyed out and says when it opens.
export default function JoinButton({ session }) {
    if (!session || !['online', 'online_1on1'].includes(session.location_type) || !session.room_code) return null;

    if (session.ended_at) {
        return <span className="text-xs text-gray-700">Ended {clock(session.ended_at)}</span>;
    }

    if (session.status !== 'confirmed') return null;

    const date = String(session.session_date).slice(0, 10);
    const start = new Date(date + 'T' + String(session.start_time).slice(0, 5) + ':00+08:00').getTime();
    const end = new Date(date + 'T' + String(session.end_time).slice(0, 5) + ':00+08:00').getTime();
    const opensAt = start - 15 * 60000;
    const now = Date.now();
    const open = now >= opensAt && now <= end + 30 * 60000;
    const closed = now > end + 30 * 60000;

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            {session.started_at && <span className="text-xs text-gray-700">Started {clock(session.started_at)}</span>}
            {open ? (
                <Link
                    href={route('online.show', session.id)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border-[1.5px] border-transparent bg-[#006B6B] px-4 py-1 text-sm font-semibold text-white hover:bg-[#005555]"
                >
                    <Icon name="video" className="h-4 w-4" strokeWidth={2} />
                    Join
                </Link>
            ) : (
                <span className="inline-flex min-h-[32px] cursor-not-allowed items-center gap-1.5 rounded-full border-[1.5px] border-black/30 bg-gray-100 px-3 py-1 text-xs text-gray-600">
                    <Icon name="video" className="h-3.5 w-3.5" strokeWidth={2} />
                    {closed ? 'Room closed' : 'Join opens ' + clock(opensAt)}
                </span>
            )}
        </span>
    );
}
