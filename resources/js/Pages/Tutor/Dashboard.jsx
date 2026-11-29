import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { formatDate } from '@/utils/formatDate';
import { useEffect, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' · ';
const DASH = '–';
const LOCATION = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };
const ONLINE = ['online', 'online_1on1'];
const PAST_PREVIEW = 5;
const MINUTE = 60000;

// Left stripe color and progress text for each state. "missed" is a past date that was never completed.
const STATES = {
    live: { stripe: '#2E8B57', text: 'text-[#1F6B43] font-semibold' },
    ready: { stripe: '#C9CED0', text: 'text-gray-700' },
    waiting: { stripe: '#E0B23A', text: 'text-[#7A5A00]' },
    done: { stripe: '#7FB6B6', text: 'text-gray-700' },
    cancelled: { stripe: '#D96B6B', text: 'text-red-800' },
    missed: { stripe: '#E0B23A', text: 'text-[#7A5A00]' },
};

// Times are stored in Manila time (UTC+8), same as the start/finish rules on the server.
function at(session, field) {
    const date = String(session.session_date).slice(0, 10);
    return new Date(date + 'T' + String(session[field]).slice(0, 5) + ':00+08:00').getTime();
}

function manilaDay(ms) {
    return new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
}

function fmtTime(value) {
    if (!value) return '';
    const [h, m] = String(value).split(':').map(Number);
    const hour = h % 12 === 0 ? 12 : h % 12;
    return hour + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM');
}

function clock(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
}

function dayLabel(session, now) {
    const date = String(session.session_date).slice(0, 10);
    if (date === manilaDay(now)) return 'Today';
    if (date === manilaDay(now + 24 * 3600000)) return 'Tomorrow';
    return formatDate(date);
}

function stateOf(session, now) {
    const today = manilaDay(now);
    const date = String(session.session_date).slice(0, 10);
    if (session.status === 'cancelled') return 'cancelled';
    if (session.status === 'completed' || session.ended_at) return 'done';
    if (session.status === 'confirmed' && session.started_at) return 'live';
    if (date < today) return 'missed';
    if (session.status === 'pending') return 'waiting';
    return 'ready';
}

function progressText(session, state) {
    switch (state) {
        case 'live': return '● Live since ' + clock(session.started_at);
        case 'done': return 'Completed' + (session.ended_at ? ' ' + clock(session.ended_at) : '');
        case 'cancelled': return 'Cancelled';
        case 'missed': return 'Not held';
        case 'waiting': return 'Waiting for admin confirmation';
        default: return 'Not started';
    }
}

const BTN = 'inline-flex items-center justify-center whitespace-nowrap rounded-xl border-[1.5px] px-4 py-2 text-sm font-medium transition disabled:cursor-wait disabled:opacity-60 ';

function Actions({ session, state, now }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const send = (name) => {
        setBusy(true);
        setError('');
        router.post(route(name, session.id), {}, {
            preserveScroll: true,
            onError: (errors) => setError(Object.values(errors)[0] || 'Could not update the session. Try again.'),
            onFinish: () => { setBusy(false); setConfirming(false); },
        });
    };

    if (!['live', 'ready'].includes(state)) return null;

    const start = at(session, 'start_time');
    const end = at(session, 'end_time');
    const isToday = String(session.session_date).slice(0, 10) === manilaDay(now);
    const online = ONLINE.includes(session.location_type) && session.room_code;
    const joinOpen = online && now >= start - 15 * MINUTE && now <= end + 30 * MINUTE;
    const canStart = state === 'ready' && isToday && now >= start - 15 * MINUTE;

    let buttons = null;

    if (state === 'live' && confirming) {
        buttons = (
            <>
                <span className="text-sm text-gray-800">End and mark completed?</span>
                <button type="button" disabled={busy} onClick={() => send('sessions.finish')} className={BTN + 'border-red-700 bg-red-700 text-white hover:bg-red-800'}>
                    {busy ? 'Ending...' : 'End session'}
                </button>
                <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={BTN + 'border-black bg-white hover:bg-gray-50'}>Keep going</button>
            </>
        );
    } else if (state === 'live') {
        buttons = (
            <>
                {joinOpen && <Link href={route('online.show', session.id)} className={BTN + 'border-black bg-[#EAF1D1] hover:opacity-80'}>Join</Link>}
                <button type="button" onClick={() => setConfirming(true)} className={BTN + 'border-red-700 bg-white text-red-700 hover:bg-red-50'}>End session</button>
            </>
        );
    } else if (canStart) {
        buttons = (
            <>
                {joinOpen && <Link href={route('online.show', session.id)} className={BTN + 'border-black bg-white hover:bg-gray-50'}>Join</Link>}
                <button type="button" disabled={busy} onClick={() => send('sessions.start')} className={BTN + 'border-black bg-[#B3DFDF] hover:opacity-80'}>
                    {busy ? 'Starting...' : 'Start session'}
                </button>
            </>
        );
    } else if (isToday && now < start) {
        buttons = <span className="text-sm text-gray-600">Opens at {new Date(start - 15 * MINUTE).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })}</span>;
    }

    return (
        <div className="flex flex-col items-end gap-1">
            <div className="flex flex-wrap items-center justify-end gap-2">{buttons}</div>
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        </div>
    );
}

function SessionRow({ session, now, past = false }) {
    const state = stateOf(session, now);
    const style = STATES[state];
    const unpaid = state !== 'cancelled' && (!session.payment || session.payment.status !== 'paid');

    return (
        <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-black/20 py-4 pl-5 pr-6 last:border-b-0" style={{ borderLeft: '6px solid ' + style.stripe }}>
            <div className="w-24 shrink-0">
                <div className="text-xl font-semibold leading-tight">{fmtTime(session.start_time)}</div>
                <div className="text-sm text-gray-600">{past ? formatDate(session.session_date) : dayLabel(session, now)}</div>
            </div>

            <div className="min-w-[220px] flex-1">
                <div className="text-lg font-semibold">
                    {session.student_profile ? session.student_profile.student_name : 'Student'}{DOT}{session.subject}
                </div>
                <div className="text-sm text-gray-700">
                    {fmtTime(session.start_time)}{DASH}{fmtTime(session.end_time)}{DOT}{session.session_type === 'class' ? 'Class' : '1-on-1'}{DOT}{LOCATION[session.location_type] || session.location_type}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className={'text-sm ' + style.text}>{progressText(session, state)}</span>
                    {unpaid && (
                        <span className="rounded-full border border-[#B98A00] bg-[#FBE7A6] px-2.5 py-0.5 text-xs font-medium text-[#6B4E00]">
                            {session.payment ? 'Payment ' + session.payment.status : 'No payment yet'}
                        </span>
                    )}
                </div>
            </div>

            {!past && <Actions session={session} state={state} now={now} />}
        </li>
    );
}

function Section({ title, subtitle, tint, children }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className={'border-b border-black px-6 py-4 ' + tint}>
                <h3 className="text-2xl" style={FONT_HEAD}>{title}</h3>
                <p className="text-gray-700">{subtitle}</p>
            </div>
            {children}
        </section>
    );
}

export default function Dashboard({ upcoming = [], past = [] }) {
    const { auth } = usePage().props;
    const firstName = (auth?.user?.name || '').split(' ')[0];
    const [now, setNow] = useState(() => Date.now());
    const [showAllPast, setShowAllPast] = useState(false);

    // Re-check the time every 30 seconds so Join and Start appear when their window opens.
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    const hour = new Date(now).getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
    const shownPast = showAllPast ? past : past.slice(0, PAST_PREVIEW);
    const live = upcoming.filter((s) => stateOf(s, now) === 'live').length;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>{greeting}{firstName ? ', ' + firstName : ''}</h1>
                    <p className="text-lg text-gray-800">
                        {upcoming.length} upcoming {upcoming.length === 1 ? 'session' : 'sessions'}
                        {live > 0 && <span className="font-semibold text-[#1F6B43]">{DOT}{live} live now</span>}
                    </p>
                </div>
            }
        >
            <Head title="Tutor Dashboard" />

            <div className="space-y-6 px-6 pb-12 pt-6 sm:px-8">
                <Section title="Upcoming sessions" subtitle="Today and later, in time order" tint="bg-[#EAF1D1]">
                    {upcoming.length === 0 ? (
                        <p className="px-6 py-5 text-gray-800">No upcoming sessions. New bookings will show up here.</p>
                    ) : (
                        <ul>{upcoming.map((s) => <SessionRow key={s.id} session={s} now={now} />)}</ul>
                    )}
                </Section>

                <Section title="Past sessions" subtitle="Completed, cancelled, and sessions whose date has passed" tint="bg-[#EEF0F0]">
                    {past.length === 0 ? (
                        <p className="px-6 py-5 text-gray-800">Finished sessions will show up here.</p>
                    ) : (
                        <>
                            <ul>{shownPast.map((s) => <SessionRow key={s.id} session={s} now={now} past />)}</ul>
                            {past.length > PAST_PREVIEW && (
                                <div className="border-t border-black/20 px-6 py-3">
                                    <button type="button" onClick={() => setShowAllPast((v) => !v)} className="text-sm font-medium text-[#006B6B] hover:underline">
                                        {showAllPast ? 'Show fewer' : 'Show all ' + past.length + ' past sessions'}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </Section>

                <p className="text-sm text-gray-600">
                    Left stripe: <span className="font-medium text-[#1F6B43]">green</span> live,{' '}
                    gray not started, <span className="font-medium text-[#7A5A00]">yellow</span> needs attention,{' '}
                    <span className="font-medium text-[#3F7F7F]">teal</span> completed,{' '}
                    <span className="font-medium text-red-800">red</span> cancelled.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}
