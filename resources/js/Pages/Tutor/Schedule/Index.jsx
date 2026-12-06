import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { fmtTime, fmtTimeRange } from '@/utils/format';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

const DOT = ' · ';
const DASH = '–';
const ROW = 76;
const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const LOCATION = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };
const LOCATION_ICON = { onsite: 'pin', home: 'home', online: 'video', online_1on1: 'video' };
// Block look per status; the legend below the calendar explains them.
const STATUS = {
    pending: { label: 'Waiting for confirmation', block: 'border-dashed bg-[#E3F1F1]', badge: 'border-dashed border-[#006B6B] bg-[#E3F1F1] text-[#00474A]' },
    confirmed: { label: 'Confirmed', block: 'bg-[#B3DFDF]', badge: 'border-[#006B6B] bg-[#B3DFDF] text-[#00474A]' },
    completed: { label: 'Completed', block: 'bg-[#BFEBC4]', badge: 'border-[#2E7D32] bg-[#BFEBC4] text-[#1B5E20]' },
};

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

function hourLabel(hour) {
    return fmtTime(String(hour).padStart(2, '0') + ':00');
}

function longDate(value) {
    return parseDate(value).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function shortDate(value) {
    return parseDate(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function rangeLabel(startIso, endIso) {
    const a = parseDate(startIso);
    const b = parseDate(endIso);
    const sm = a.toLocaleDateString('en-US', { month: 'short' });
    const bm = b.toLocaleDateString('en-US', { month: 'short' });
    return sm + ' ' + a.getDate() + DASH + (sm === bm ? '' : bm + ' ') + b.getDate() + ', ' + b.getFullYear();
}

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

function StatusBadge({ status }) {
    const look = STATUS[status] || STATUS.confirmed;
    return <span className={'inline-flex rounded-full border-[1.5px] px-2.5 py-0.5 text-xs font-semibold ' + look.badge}>{look.label}</span>;
}

// Session details pop-up: opened from a calendar block, the phone list, or Up next.
function SessionModal({ session, onClose }) {
    return (
        <Modal show={Boolean(session)} onClose={onClose} maxWidth="md">
            {session && (
                <div>
                    <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-black bg-[#B3DFDF] px-5 py-4 sm:px-6">
                        <div className="min-w-0">
                            <h2 className="font-display text-2xl font-bold">{session.subject}</h2>
                            <p className="text-gray-800">with {session.student || 'your student'}{session.grade ? DOT + session.grade : ''}</p>
                        </div>
                        <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black bg-white hover:bg-gray-50">
                            <Icon name="close" className="h-5 w-5" />
                        </button>
                    </div>
                    <dl className="space-y-3 px-5 py-5 sm:px-6">
                        {[
                            ['calendar', 'Date', longDate(session.date)],
                            ['clock', 'Time', fmtTimeRange(session.start, session.end)],
                            [LOCATION_ICON[session.location] || 'pin', 'Place', (LOCATION[session.location] || session.location) + (session.type ? DOT + (session.type === 'class' ? 'Class' : '1-on-1') : '')],
                        ].map(([icon, label, value]) => (
                            <div key={label} className="flex items-start gap-3">
                                <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-[#006B6B]" />
                                <dt className="sr-only">{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                        <div className="flex items-center gap-3">
                            <Icon name="info" className="h-5 w-5 shrink-0 text-[#006B6B]" />
                            <dt className="sr-only">Status</dt>
                            <dd><StatusBadge status={session.status} /></dd>
                        </div>
                    </dl>
                    <div className="flex flex-wrap justify-end gap-3 border-t border-black/15 px-5 py-4 sm:px-6">
                        <Button variant="secondary" onClick={onClose}>Close</Button>
                        <Button icon="arrowRight" href={route('tutor.dashboard', { focus: 'session-' + session.id })}>Open on dashboard</Button>
                    </div>
                </div>
            )}
        </Modal>
    );
}

// Desktop and tablet: a week grid with time rows.
function WeekGrid({ days, sessions, today, onOpen }) {
    const startHour = Math.min(8, ...sessions.map((s) => Math.floor(minutes(s.start) / 60)));
    const endHour = Math.max(19, ...sessions.map((s) => Math.ceil(minutes(s.end) / 60)));
    const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
    const bodyHeight = (endHour - startHour) * ROW;

    return (
        <div className="hidden overflow-x-auto rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-3 md:block lg:p-4">
            <div className="min-w-[620px]">
                <div className="grid grid-cols-[4.25rem_repeat(7,minmax(0,1fr))]">
                    <div />
                    {days.map((day) => (
                        <div key={day.iso} className="pb-2 text-center text-sm leading-tight">
                            <div className={day.iso === today ? 'font-semibold text-[#006B6B]' : ''}>{day.name}</div>
                            <div className={'mx-auto mt-0.5 w-fit rounded-full px-2 font-semibold ' + (day.iso === today ? 'bg-[#006B6B] text-white' : '')}>{day.label}</div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-[4.25rem_repeat(7,minmax(0,1fr))]">
                    <div className="relative" style={{ height: bodyHeight }}>
                        {hours.map((hour, i) => (
                            <span key={hour} className="absolute right-2 text-xs text-gray-700" style={{ top: i * ROW - 8 }}>
                                {hourLabel(hour)}
                            </span>
                        ))}
                    </div>
                    {days.map((day) => {
                        const { placed, count } = layoutDay(sessions.filter((s) => s.date === day.iso));
                        return (
                            <div key={day.iso} className={'relative border-l border-black/40 ' + (day.iso === today ? 'bg-white/50' : '')} style={{ height: bodyHeight }}>
                                {hours.map((hour, i) => (
                                    <div key={hour} className="absolute left-0 right-0 border-t border-black/25" style={{ top: i * ROW }} />
                                ))}
                                {placed.map(({ s, lane }) => {
                                    const top = ((minutes(s.start) - startHour * 60) / 60) * ROW + 2;
                                    const height = Math.max(((minutes(s.end) - minutes(s.start)) / 60) * ROW - 4, 30);
                                    return (
                                        <button
                                            type="button"
                                            key={s.id}
                                            onClick={() => onOpen(s)}
                                            aria-label={(s.student || 'Student') + DOT + s.subject + DOT + fmtTimeRange(s.start, s.end) + DOT + (STATUS[s.status]?.label || s.status)}
                                            className={'absolute overflow-hidden rounded-xl border-[1.5px] border-black px-1.5 py-1 text-left text-xs leading-tight transition hover:z-10 hover:shadow-md focus:z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] ' + (STATUS[s.status]?.block || STATUS.confirmed.block)}
                                            style={{
                                                top,
                                                height,
                                                left: 'calc(' + (lane * 100) / count + '% + 2px)',
                                                width: 'calc(' + 100 / count + '% - 4px)',
                                            }}
                                        >
                                            <span className="block truncate font-bold">{s.student || 'Student'}</span>
                                            <span className="block truncate">{s.subject}</span>
                                            <span className="block truncate text-[10px]">{fmtTime(s.start)}{DASH}{fmtTime(s.end)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>
            {sessions.length === 0 && <p className="py-4 text-center text-gray-700">No sessions on your schedule this week.</p>}
        </div>
    );
}

// Phones: the same week as a day-by-day list.
function WeekAgenda({ days, sessions, today, onOpen }) {
    return (
        <div className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white md:hidden">
            {days.map((day) => {
                const list = sessions.filter((s) => s.date === day.iso).sort((a, b) => minutes(a.start) - minutes(b.start));
                return (
                    <div key={day.iso} className="border-b border-black/15 last:border-b-0">
                        <div className={'flex items-center justify-between px-4 py-2 text-sm font-semibold ' + (day.iso === today ? 'bg-[#006B6B] text-white' : 'bg-[#EAF1D1]')}>
                            <span>{day.name}{DOT}{day.label}</span>
                            {day.iso === today && <span className="text-xs font-normal">Today</span>}
                        </div>
                        {list.length === 0 ? (
                            <p className="px-4 py-2.5 text-sm text-gray-500">No sessions</p>
                        ) : (
                            <ul className="space-y-2 p-3">
                                {list.map((s) => (
                                    <li key={s.id}>
                                        <button
                                            type="button"
                                            onClick={() => onOpen(s)}
                                            className={'flex w-full items-center gap-3 rounded-2xl border-[1.5px] border-black px-3 py-2.5 text-left ' + (STATUS[s.status]?.block || STATUS.confirmed.block)}
                                        >
                                            <span className="w-[4.5rem] shrink-0 text-sm font-semibold leading-tight">{fmtTime(s.start)}<span className="block text-xs font-normal text-gray-700">to {fmtTime(s.end)}</span></span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-semibold">{s.student || 'Student'}</span>
                                                <span className="block truncate text-sm">{s.subject}{DOT}{LOCATION[s.location] || s.location}</span>
                                            </span>
                                            <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-gray-600" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function Legend() {
    return (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700" aria-label="Color key">
            {Object.entries(STATUS).map(([key, look]) => (
                <li key={key} className="inline-flex items-center gap-2">
                    <span className={'h-4 w-6 rounded-md border-[1.5px] border-black ' + look.block} aria-hidden="true" />
                    {look.label}
                </li>
            ))}
        </ul>
    );
}

export default function Index({ sessions = [], upNext = [], week, summary }) {
    const [open, setOpen] = useState(null);
    const start = parseDate(week.start);
    const today = week.today;
    const days = Array.from({ length: 7 }).map((_, i) => {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        return {
            iso: isoDate(date),
            name: DAY_NAMES[i],
            label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        };
    });

    const teaching = Number.isInteger(summary.hours) ? summary.hours : Number(summary.hours).toFixed(1);

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">My schedule</h1>
                    <p className="text-gray-700">
                        {rangeLabel(week.start, week.end)}{DOT}{summary.count} {summary.count === 1 ? 'session' : 'sessions'}{DOT}{teaching} teaching hours
                    </p>
                </div>
            }
        >
            <Head title="My Schedule" />

            <div className="space-y-4 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                        <Button size="sm" variant="secondary" href={route('tutor.schedule.index', { week: week.offset - 1 })} preserveScroll aria-label="Previous week">
                            <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} />
                        </Button>
                        <Button size="sm" variant={week.offset === 0 ? 'soft' : 'secondary'} href={route('tutor.schedule.index')} preserveScroll>
                            {week.offset === 0 ? 'This week' : 'Back to this week'}
                        </Button>
                        <Button size="sm" variant="secondary" href={route('tutor.schedule.index', { week: week.offset + 1 })} preserveScroll aria-label="Next week">
                            <Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                        </Button>
                    </div>
                    <Button size="sm" variant="soft" icon="clock" href={route('tutor.profile.edit') + '#availability'} className="sm:ml-auto">
                        Update availability
                    </Button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="min-w-0 space-y-3 lg:col-span-2">
                        <WeekGrid days={days} sessions={sessions} today={today} onOpen={setOpen} />
                        <WeekAgenda days={days} sessions={sessions} today={today} onOpen={setOpen} />
                        <Legend />
                    </div>

                    <section className="h-fit overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
                        <div className="flex items-start gap-3 border-b-[1.5px] border-black bg-[#B3DFDF] px-5 py-4">
                            <Icon name="calendar" className="mt-1 h-5 w-5 shrink-0 text-[#006B6B]" />
                            <div>
                                <h2 className="font-display text-xl font-semibold">Up next</h2>
                                <p className="text-sm text-gray-700">Your next confirmed sessions</p>
                            </div>
                        </div>
                        <div className="space-y-3 p-4">
                            {upNext.length === 0 && (
                                <p className="text-sm text-gray-700">No confirmed sessions coming up. Sessions appear here once the studio confirms them.</p>
                            )}
                            {upNext.map((s) => (
                                <button
                                    type="button"
                                    key={s.id}
                                    onClick={() => setOpen(s)}
                                    className="block w-full rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] p-4 text-left hover:bg-[#dfe9c0]"
                                >
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="min-w-0">
                                            <span className="block truncate text-lg font-bold">{s.student || 'Student'}</span>
                                            <span className="block truncate">{s.subject}</span>
                                        </span>
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs">
                                            <Icon name={LOCATION_ICON[s.location] || 'pin'} className="h-3.5 w-3.5 text-[#006B6B]" />
                                            {LOCATION[s.location] || s.location}
                                        </span>
                                    </span>
                                    <span className="mt-2 block text-sm text-gray-800">
                                        {shortDate(s.date)}{DOT}{fmtTimeRange(s.start, s.end)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </section>
                </div>
            </div>

            <SessionModal session={open} onClose={() => setOpen(null)} />
        </AuthenticatedLayout>
    );
}
