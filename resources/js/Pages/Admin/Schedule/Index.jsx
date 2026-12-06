import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AutoAssignModal from '@/Components/AutoAssignModal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/Components/ConfirmDialog';
import { fmtTime, fmtTimeRange, formatDate, moneyExact } from '@/utils/format';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import {
    DetailList, EmptyState, InlineError, LOCATION_LABEL, ModalFooter, ModalHeader, PAGE, PageHeader, PaymentBadge, SessionBadge,
    inlineError, typeLabel,
} from '../Partials/AdminUi';

const DOT = ' · ';
const DASH = ' – ';
const COLORS = ['#DDD3A0', '#F2B3B3', '#B3DFDF', '#B3F0B8', '#DCD6F7', '#F4D6A8', '#C9E4A8'];
const ROW = 72;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseDate(value) {
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
}

function isoDate(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function minutes(value) {
    const [h, m] = String(value || '0:0').split(':').map(Number);
    return h * 60 + m;
}

const hourLabel = (hour) => fmtTime(String(hour).padStart(2, '0') + ':00');

function layoutDay(list) {
    const sorted = [...list].sort((a, b) => minutes(a.start) - minutes(b.start));
    const lanes = [];
    const placed = sorted.map((s) => {
        let lane = lanes.findIndex((end) => end <= minutes(s.start));
        if (lane === -1) {
            lane = lanes.length;
            lanes.push(0);
        }
        lanes[lane] = minutes(s.end);
        return { s, lane };
    });
    return { placed, count: Math.max(lanes.length, 1) };
}

// Pending requests are drawn dashed and lighter, so they stand apart from confirmed sessions.
const blockStyle = (s, color) => (s.status === 'pending'
    ? { backgroundColor: color + '88', borderStyle: 'dashed' }
    : { backgroundColor: color });

function SessionModal({ session: s, onClose, onReassign }) {
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');
    const payment = s.payment;
    const paid = payment?.status === 'paid';

    const details = [
        ['Student', s.student || '-'],
        ['Subject', s.subject],
        ['When', formatDate(s.date) + ', ' + fmtTime(s.start)],
        ...(payment ? [['Amount', moneyExact(payment.amount)]] : []),
    ];

    const run = async (key, url, question) => {
        if (!(await confirmAction({ details, ...question }))) return;
        setBusy(key);
        setError('');
        router.patch(url, {}, {
            preserveScroll: true,
            onError: (e) => setError(inlineError(e) || ''),
            onFinish: () => setBusy(null),
        });
    };

    return (
        <>
            <ModalHeader title={s.student || 'Session'} subtitle={s.subject + DOT + (s.tutor || 'No tutor')} onClose={onClose} />
            <div className="space-y-4 px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                    <SessionBadge status={s.status} />
                    <PaymentBadge status={payment?.status} />
                </div>
                <DetailList rows={[
                    ['Date', formatDate(s.date)],
                    ['Time', fmtTimeRange(s.start, s.end)],
                    ['Tutor', s.tutor || '-'],
                    ['Grade', s.grade || '-'],
                    ['Parent', s.parent || '-'],
                    ['Type', typeLabel(s.session_type) + DOT + (LOCATION_LABEL[s.location] || s.location || '-')],
                    payment && ['Amount', moneyExact(payment.amount)],
                ]} />
                {s.status === 'pending' && !paid && payment && (
                    <p className="flex items-start gap-2 text-sm text-gray-700">
                        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />The session can be confirmed once its payment is marked as paid.
                    </p>
                )}
                <InlineError message={error} />
            </div>
            <ModalFooter className="justify-between">
                <Link href={route('admin.sessions.index', { student: s.student_id })} className="inline-flex min-h-[42px] items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline">
                    Student&rsquo;s sessions<Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                </Link>
                <div className="flex flex-wrap gap-2">
                    {s.status === 'pending' && (
                        <Button variant="secondary" icon="sparkles" disabled={busy !== null} onClick={() => onReassign(s)}>Change tutor</Button>
                    )}
                    {s.status === 'pending' && payment && !paid && (
                        <Button variant="soft" icon="wallet" busy={busy === 'paid'} busyLabel="Saving..." disabled={busy !== null}
                            onClick={() => run('paid', route('admin.payments.mark-paid', payment.id), {
                                title: 'Mark this payment as paid?',
                                message: 'Only do this after the money has been received. The parent and tutor will be notified.',
                                confirmLabel: 'Yes, mark as paid',
                            })}>
                            Mark paid
                        </Button>
                    )}
                    {s.status === 'pending' && paid && (
                        <Button icon="check" busy={busy === 'confirm'} busyLabel="Confirming..." disabled={busy !== null}
                            onClick={() => run('confirm', route('admin.sessions.confirm', s.id), {
                                title: 'Confirm this session?',
                                message: 'The parent and tutor will be told the session is confirmed.',
                                confirmLabel: 'Yes, confirm',
                            })}>
                            Confirm
                        </Button>
                    )}
                </div>
            </ModalFooter>
        </>
    );
}

export default function Index({ sessions = [], tutors = [], week }) {
    const [assignFor, setAssignFor] = useState(undefined); // undefined = closed, null = choose inside, id = that request
    const [openId, setOpenId] = useState(null);
    const open = sessions.find((s) => s.id === openId) || null;

    const start = parseDate(week.start);
    const days = Array.from({ length: 7 }).map((_, i) => {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        return {
            iso: isoDate(date),
            name: DAY_NAMES[i],
            label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            long: date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
        };
    });
    const todayIso = isoDate(new Date());

    const colorOf = (id) => {
        const index = tutors.findIndex((t) => Number(t.id) === Number(id));
        return COLORS[(index < 0 ? Number(id) : index) % COLORS.length];
    };

    const startHour = Math.min(8, ...sessions.map((s) => Math.floor(minutes(s.start) / 60)));
    const endHour = Math.max(19, ...sessions.map((s) => Math.ceil(minutes(s.end) / 60)));
    const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
    const bodyHeight = (endHour - startHour) * ROW;
    const range = days[0].label + DASH + days[6].label + ', ' + start.getFullYear();
    const pendingCount = sessions.filter((s) => s.status === 'pending').length;

    const navClass = 'flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-black bg-white hover:bg-[#EAF1D1]';

    return (
        <AuthenticatedLayout
            header={<PageHeader title="Schedule" subtitle="All booked sessions across tutors, color-coded per tutor" />}
        >
            <Head title="Schedule" />

            <div className={PAGE}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={route('admin.schedule.index', { week: week.offset - 1 })} preserveScroll className={navClass} aria-label="Previous week">
                            <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2.2} />
                        </Link>
                        <span className="min-w-[10rem] text-center font-semibold" aria-live="polite">{range}</span>
                        <Link href={route('admin.schedule.index', { week: week.offset + 1 })} preserveScroll className={navClass} aria-label="Next week">
                            <Icon name="arrowRight" className="h-4 w-4" strokeWidth={2.2} />
                        </Link>
                        {week.offset !== 0 && (
                            <Button href={route('admin.schedule.index')} variant="secondary" size="sm" icon="calendar" preserveScroll>This week</Button>
                        )}
                    </div>
                    <Button icon="sparkles" onClick={() => setAssignFor(null)}>Auto-assign</Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                    {tutors.length === 0 && <span className="text-gray-700">No verified tutors yet.</span>}
                    {tutors.map((tutor) => (
                        <span key={tutor.id} className="inline-flex items-center gap-2">
                            <span className="h-3.5 w-3.5 rounded-full border border-black/30" style={{ backgroundColor: colorOf(tutor.id) }} />
                            {tutor.name}
                        </span>
                    ))}
                    <span className="inline-flex items-center gap-2 text-gray-700">
                        <span className="h-3.5 w-5 rounded border-[1.5px] border-dashed border-black bg-white" />Pending request
                    </span>
                </div>

                {sessions.length === 0 ? (
                    <div className="rounded-3xl border-[1.5px] border-dashed border-black/40 bg-white">
                        <EmptyState icon="calendar" title="No sessions this week">
                            Nothing is booked for {range}. Use the arrows to look at other weeks.
                        </EmptyState>
                    </div>
                ) : (
                    pendingCount > 0 && (
                        <p className="text-sm text-gray-700">{pendingCount} pending {pendingCount === 1 ? 'request' : 'requests'} this week. Tap a session for details and actions.</p>
                    )
                )}

                {sessions.length > 0 && (
                    <>
                        {/* Phones: a simple list per day */}
                        <div className="space-y-3 md:hidden">
                            {days.map((day) => {
                                const list = sessions.filter((s) => s.date === day.iso).sort((a, b) => minutes(a.start) - minutes(b.start));
                                if (list.length === 0) return null;
                                return (
                                    <section key={day.iso} className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
                                        <h2 className={'border-b border-black/20 px-4 py-2 text-sm font-semibold ' + (day.iso === todayIso ? 'bg-[#B3DFDF]' : 'bg-[#EAF1D1]')}>
                                            {day.long}{day.iso === todayIso ? DOT + 'Today' : ''}
                                        </h2>
                                        <ul className="divide-y divide-black/10">
                                            {list.map((s) => (
                                                <li key={s.id}>
                                                    <button type="button" onClick={() => setOpenId(s.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50">
                                                        <span className="h-10 w-2 shrink-0 rounded-full border border-black/40" style={blockStyle(s, colorOf(s.tutor_id))} />
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block font-semibold">{s.student || 'Student'}</span>
                                                            <span className="block text-sm text-gray-700">{fmtTimeRange(s.start, s.end)}{DOT}{s.subject}{DOT}{s.tutor || '-'}</span>
                                                        </span>
                                                        <SessionBadge status={s.status} />
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                );
                            })}
                        </div>

                        {/* Tablets and up: week grid */}
                        <div className="hidden overflow-x-auto rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-3 md:block lg:p-4">
                            <div className="min-w-[680px]">
                                <div className="grid grid-cols-[4rem_repeat(7,minmax(0,1fr))]">
                                    <div />
                                    {days.map((day) => (
                                        <div key={day.iso} className="pb-2 text-center text-sm leading-tight">
                                            <div className="text-xs uppercase tracking-wide text-gray-700">{day.name}</div>
                                            <div className={'mx-auto mt-0.5 inline-block rounded-full px-2 font-semibold ' + (day.iso === todayIso ? 'bg-[#006B6B] text-white' : '')}>{day.label}</div>
                                        </div>
                                    ))}
                                </div>

                                <div className="grid grid-cols-[4rem_repeat(7,minmax(0,1fr))] rounded-2xl bg-white">
                                    <div className="relative" style={{ height: bodyHeight }}>
                                        {hours.map((hour, i) => (
                                            <span key={hour} className="absolute right-2 text-xs text-gray-600" style={{ top: Math.max(0, i * ROW - 8) }}>
                                                {hourLabel(hour)}
                                            </span>
                                        ))}
                                    </div>
                                    {days.map((day) => {
                                        const { placed, count } = layoutDay(sessions.filter((s) => s.date === day.iso));
                                        return (
                                            <div key={day.iso} className="relative border-l border-black/20" style={{ height: bodyHeight }}>
                                                {hours.map((hour, i) => (
                                                    <div key={hour} className="absolute left-0 right-0 border-t border-black/10" style={{ top: i * ROW }} />
                                                ))}
                                                {placed.map(({ s, lane }) => {
                                                    const top = ((minutes(s.start) - startHour * 60) / 60) * ROW + 2;
                                                    const height = Math.max(((minutes(s.end) - minutes(s.start)) / 60) * ROW - 4, 30);
                                                    return (
                                                        <button
                                                            type="button"
                                                            key={s.id}
                                                            onClick={() => setOpenId(s.id)}
                                                            aria-label={(s.student || 'Session') + DOT + s.subject + DOT + fmtTimeRange(s.start, s.end) + (s.status === 'pending' ? DOT + 'pending' : '')}
                                                            className="absolute overflow-hidden rounded-xl border-[1.5px] border-black px-1.5 py-1 text-left text-xs leading-tight transition hover:z-10 hover:shadow-md focus:z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B]"
                                                            style={{
                                                                top,
                                                                height,
                                                                left: 'calc(' + (lane * 100) / count + '% + 2px)',
                                                                width: 'calc(' + 100 / count + '% - 4px)',
                                                                ...blockStyle(s, colorOf(s.tutor_id)),
                                                            }}
                                                        >
                                                            <span className="block truncate font-bold">{s.student || 'Student'}</span>
                                                            <span className="block truncate">{s.subject}</span>
                                                            <span className="block truncate text-[10px]">{fmtTime(s.start)}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <Modal show={open !== null} onClose={() => setOpenId(null)} maxWidth="lg">
                {open && (
                    <SessionModal
                        key={open.id}
                        session={open}
                        onClose={() => setOpenId(null)}
                        onReassign={(s) => { setOpenId(null); setAssignFor(s.id); }}
                    />
                )}
            </Modal>
            <AutoAssignModal show={assignFor !== undefined} sessionId={assignFor} onClose={() => setAssignFor(undefined)} />
        </AuthenticatedLayout>
    );
}
