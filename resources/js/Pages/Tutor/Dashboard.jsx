import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import WrapUpPanel from '@/Components/WrapUpPanel';
import { confirmAction } from '@/Components/ConfirmDialog';
import { fmtTime, fmtTimeRange, formatDate } from '@/utils/format';
import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useFocus } from '@/focus';

const DOT = ' · ';
const LOCATION = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };
const LOCATION_ICON = { onsite: 'pin', home: 'home', online: 'video', online_1on1: 'video' };
const ONLINE = ['online', 'online_1on1'];
const PAST_PREVIEW = 5;
const MINUTE = 60000;

// Left stripe color and progress text for each state. "missed" is a past date that was never completed.
const STATES = {
    live: { stripe: '#2E8B57', text: 'text-[#1F6B43] font-semibold', label: 'Live' },
    ready: { stripe: '#C9CED0', text: 'text-gray-700', label: 'Not started' },
    waiting: { stripe: '#E0B23A', text: 'text-[#7A5A00]', label: 'Needs attention' },
    done: { stripe: '#7FB6B6', text: 'text-gray-700', label: 'Completed' },
    cancelled: { stripe: '#D96B6B', text: 'text-red-800', label: 'Cancelled' },
};
const LEGEND = ['live', 'ready', 'waiting', 'done', 'cancelled'];
STATES.missed = STATES.waiting;

// Times are stored in Manila time (UTC+8), same as the start/finish rules on the server.
function at(session, field) {
    const date = String(session.session_date).slice(0, 10);
    return new Date(date + 'T' + String(session[field]).slice(0, 5) + ':00+08:00').getTime();
}

function manilaDay(ms) {
    return new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
}

function manilaHour(ms) {
    return new Date(ms + 8 * 3600000).getUTCHours();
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
        case 'live': return 'Live since ' + clock(session.started_at);
        case 'done': return 'Completed' + (session.ended_at ? ' ' + clock(session.ended_at) : '');
        case 'cancelled': return 'Cancelled';
        case 'missed': return 'Not held';
        case 'waiting': return 'Waiting for studio confirmation';
        default: return 'Not started';
    }
}

// Start / Join / End. A refused action (too early, not confirmed) shows in the layout's toast.
function Actions({ session, state, now }) {
    const [busy, setBusy] = useState(null);

    const send = (name) => {
        setBusy(name);
        router.post(route(name, session.id), {}, { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    const finish = async () => {
        const yes = await confirmAction({
            title: 'End this session?',
            message: 'It will be marked as completed, and you can add a note and photos for the parent.',
            confirmLabel: 'Yes, end session',
        });
        if (yes) send('sessions.finish');
    };

    if (!['live', 'ready'].includes(state)) return null;

    const start = at(session, 'start_time');
    const end = at(session, 'end_time');
    const isToday = String(session.session_date).slice(0, 10) === manilaDay(now);
    const online = ONLINE.includes(session.location_type) && session.room_code;
    const joinOpen = online && now >= start - 15 * MINUTE && now <= end + 30 * MINUTE;
    const canStart = state === 'ready' && isToday && now >= start - 15 * MINUTE;

    let buttons = null;

    if (state === 'live') {
        buttons = (
            <>
                {joinOpen && <Button size="sm" variant="soft" icon="video" href={route('online.show', session.id)}>Join class</Button>}
                <Button size="sm" variant="dangerOutline" onClick={finish} busy={busy === 'sessions.finish'} busyLabel="Ending...">End session</Button>
            </>
        );
    } else if (canStart) {
        buttons = joinOpen ? (
            // Opening the online room starts the class, so one button is enough.
            <Button size="sm" icon="video" href={route('online.show', session.id)}>Start &amp; join</Button>
        ) : (
            <Button size="sm" icon="checkCircle" onClick={() => send('sessions.start')} busy={busy === 'sessions.start'} busyLabel="Starting...">Start session</Button>
        );
    } else if (isToday && now < start) {
        buttons = (
            <span className="inline-flex items-center gap-1.5 text-sm text-gray-600">
                <Icon name="clock" className="h-4 w-4" /> Opens at {clock(start - 15 * MINUTE)}
            </span>
        );
    }

    return buttons ? <div className="flex flex-wrap items-center gap-2 sm:justify-end">{buttons}</div> : null;
}

function SessionRow({ session, now, past = false, onWrapUp }) {
    const state = stateOf(session, now);
    const style = STATES[state];
    const unpaid = state !== 'cancelled' && (!session.payment || session.payment.status !== 'paid');

    return (
        <li
            data-focus={'session-' + session.id}
            className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-black/15 py-4 pl-4 pr-4 last:border-b-0 sm:pl-5 sm:pr-6"
            style={{ borderLeft: '6px solid ' + style.stripe }}
        >
            <div className="w-20 shrink-0 sm:w-24">
                <div className="text-lg font-semibold leading-tight sm:text-xl">{fmtTime(session.start_time)}</div>
                <div className="text-sm text-gray-600">{past ? formatDate(session.session_date) : dayLabel(session, now)}</div>
            </div>

            <div className="min-w-0 flex-1 basis-52">
                <div className="text-lg font-semibold">
                    {session.student_profile ? session.student_profile.student_name : 'Student'}{DOT}{session.subject}
                </div>
                <div className="flex flex-wrap items-center gap-x-1 text-sm text-gray-700">
                    <Icon name={LOCATION_ICON[session.location_type] || 'pin'} className="h-4 w-4 text-[#006B6B]" />
                    {fmtTimeRange(session.start_time, session.end_time)}{DOT}{session.session_type === 'class' ? 'Class' : '1-on-1'}{DOT}{LOCATION[session.location_type] || session.location_type}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className={'inline-flex items-center gap-1.5 text-sm ' + style.text}>
                        {state === 'live' && <span className="h-2 w-2 animate-pulse rounded-full bg-[#2E8B57]" aria-hidden="true" />}
                        {progressText(session, state)}
                    </span>
                    {unpaid && (
                        <span className="rounded-full border border-[#B98A00] bg-[#FBE7A6] px-2.5 py-0.5 text-xs font-medium text-[#6B4E00]">
                            {session.payment ? 'Payment ' + session.payment.status : 'No payment yet'}
                        </span>
                    )}
                </div>
            </div>

            {!past && <Actions session={session} state={state} now={now} />}
            {past && session.status === 'completed' && <WrapUpButton session={session} onClick={() => onWrapUp(session.id)} />}
        </li>
    );
}

// Past completed sessions: show whether the tutor added a note and photos, and open the wrap-up panel.
function WrapUpButton({ session, onClick }) {
    const photos = (session.photos || []).length;
    const done = Boolean(session.progress_note) || photos > 0;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {done ? (
                <span className="rounded-full border border-[#5d7a49] bg-[#EAF1D1] px-2.5 py-0.5 text-xs font-medium text-[#2f4a22]">
                    {session.progress_note ? 'Note' : 'No note'}{photos > 0 ? DOT + photos + (photos === 1 ? ' photo' : ' photos') : ''}
                </span>
            ) : (
                <span className="rounded-full border border-[#B98A00] bg-[#FBE7A6] px-2.5 py-0.5 text-xs font-medium text-[#6B4E00]">No note yet</span>
            )}
            <Button size="sm" variant={done ? 'secondary' : 'primary'} icon={done ? 'edit' : 'camera'} onClick={onClick}>
                {done ? 'Edit note & photos' : 'Add note & photos'}
            </Button>
        </div>
    );
}

function Section({ title, subtitle, icon, tint, children }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className={'flex items-start gap-3 border-b-[1.5px] border-black px-5 py-4 sm:px-6 ' + tint}>
                <Icon name={icon} className="mt-1 h-5 w-5 shrink-0 text-[#006B6B]" />
                <div>
                    <h2 className="font-display text-xl font-semibold sm:text-2xl">{title}</h2>
                    <p className="text-sm text-gray-700">{subtitle}</p>
                </div>
            </div>
            {children}
        </section>
    );
}

function Empty({ icon, children }) {
    return (
        <div className="flex items-center gap-3 px-5 py-6 text-gray-700 sm:px-6">
            <Icon name={icon} className="h-6 w-6 shrink-0 text-[#8FB27A]" />
            <p>{children}</p>
        </div>
    );
}

export default function Dashboard({ upcoming = [], past = [], wrapUp = null }) {
    // Opens by itself right after End session (or an online class), and from Past sessions.
    const [wrapId, setWrapId] = useState(wrapUp);
    useEffect(() => { if (wrapUp) setWrapId(wrapUp); }, [wrapUp]);
    const wrapSession = past.find((s) => s.id === wrapId) || null;
    const { auth } = usePage().props;
    const firstName = (auth?.user?.name || '').split(' ')[0];
    const [now, setNow] = useState(() => Date.now());
    const [showAllPast, setShowAllPast] = useState(false);
    const focus = useFocus();

    // A notification about an older session opens the full past list.
    useEffect(() => {
        if (past.slice(PAST_PREVIEW).some((s) => 'session-' + s.id === focus)) setShowAllPast(true);
    }, [focus]);

    // Re-check the time every 30 seconds so Join and Start appear when their window opens.
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(timer);
    }, []);

    const hour = manilaHour(now);
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const shownPast = showAllPast ? past : past.slice(0, PAST_PREVIEW);
    const live = upcoming.filter((s) => stateOf(s, now) === 'live').length;
    const needNote = past.filter((s) => s.status === 'completed' && !s.progress_note && !(s.photos || []).length).length;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">{greeting}{firstName ? ', ' + firstName : ''}</h1>
                    <p className="text-gray-700">
                        {upcoming.length} upcoming {upcoming.length === 1 ? 'session' : 'sessions'}
                        {live > 0 && <span className="font-semibold text-[#1F6B43]">{DOT}{live} live now</span>}
                        {needNote > 0 && <span>{DOT}{needNote} {needNote === 1 ? 'needs' : 'need'} a note</span>}
                    </p>
                </div>
            }
        >
            <Head title="Tutor Dashboard" />

            <div className="space-y-6 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <Section title="Upcoming sessions" subtitle="Today and later, in time order" icon="calendar" tint="bg-[#EAF1D1]">
                    {upcoming.length === 0 ? (
                        <Empty icon="calendar">No upcoming sessions. New bookings will show up here.</Empty>
                    ) : (
                        <ul>{upcoming.map((s) => <SessionRow key={s.id} session={s} now={now} />)}</ul>
                    )}
                </Section>

                <Section title="Past sessions" subtitle="Completed, cancelled, and sessions whose date has passed" icon="clipboard" tint="bg-[#B3DFDF]">
                    {past.length === 0 ? (
                        <Empty icon="clipboard">Finished sessions will show up here.</Empty>
                    ) : (
                        <>
                            <ul>{shownPast.map((s) => <SessionRow key={s.id} session={s} now={now} past onWrapUp={setWrapId} />)}</ul>
                            {past.length > PAST_PREVIEW && (
                                <div className="border-t border-black/15 px-5 py-3 sm:px-6">
                                    <button
                                        type="button"
                                        onClick={() => setShowAllPast((v) => !v)}
                                        className="inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline"
                                    >
                                        {showAllPast ? 'Show fewer' : 'Show all ' + past.length + ' past sessions'}
                                        <Icon name="chevronDown" className={'h-4 w-4 transition ' + (showAllPast ? 'rotate-180' : '')} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </Section>

                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700" aria-label="Color key">
                    {LEGEND.map((key) => (
                        <li key={key} className="inline-flex items-center gap-2">
                            <span className="h-4 w-1.5 rounded-full" style={{ background: STATES[key].stripe }} aria-hidden="true" />
                            {STATES[key].label}
                        </li>
                    ))}
                </ul>
            </div>
            <WrapUpPanel session={wrapSession} onClose={() => setWrapId(null)} />
        </AuthenticatedLayout>
    );
}
