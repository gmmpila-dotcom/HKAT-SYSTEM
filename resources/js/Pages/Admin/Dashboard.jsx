import JoinButton from '@/Components/JoinButton';
import SessionProgress from '@/Components/SessionProgress';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDate, fmtTimeRange, fmtTime, initials, money } from '@/utils/format';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Card, EmptyState, InlineError, LOCATION_LABEL, PAGE, PageHeader, PaymentBadge, SessionBadge, inlineError, typeLabel,
} from './Partials/AdminUi';

const DOT = ' · ';
const TUTOR_COLORS = ['#3F6B3F', '#D9B600', '#B03030', '#A64BC8', '#7F9BC0', '#2E8B8B', '#C97B2A'];
const TODAY_LIMIT = 5;

function minutes(value) {
    const [h, m] = String(value || '0:0').split(':').map(Number);
    return h * 60 + m;
}

function duration(start, end) {
    const total = minutes(end) - minutes(start);
    if (total <= 0) return '';
    if (total < 60) return total + ' mins';
    const hrs = total / 60;
    return (Number.isInteger(hrs) ? hrs : hrs.toFixed(1)) + (hrs === 1 ? ' hr' : ' hrs');
}

function shortDay(value) {
    if (!value) return '';
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

const tutorColor = (id) => TUTOR_COLORS[Number(id || 0) % TUTOR_COLORS.length];

// One compact line per session. Phones stack the time above the details.
function SessionLine({ session, showDay = false }) {
    const student = session.student_profile || {};
    const tutor = session.tutor || {};

    return (
        <div className="flex flex-col gap-2 border-b border-black/15 px-4 py-3 last:border-b-0 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 text-sm leading-snug sm:block">
                <div>
                    {showDay && <div className="font-semibold text-[#006B6B]">{shortDay(session.session_date)}</div>}
                    <div className="font-semibold">{fmtTimeRange(session.start_time, session.end_time)}</div>
                    {!showDay && <div className="text-gray-600">{duration(session.start_time, session.end_time)}</div>}
                </div>
                <span className="sm:hidden"><SessionBadge status={session.status} /></span>
            </div>
            <div className="flex min-w-0 items-center gap-3">
                <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: tutorColor(session.tutor_id) }} aria-hidden="true" />
                <div className="min-w-0">
                    <div className="break-words"><span className="font-semibold">{student.student_name || '-'}</span>{DOT}{session.subject}{DOT}{tutor.name || 'Tutor'}</div>
                    {!showDay && <div className="flex flex-wrap items-center gap-2"><JoinButton session={session} /><SessionProgress session={session} /></div>}
                </div>
            </div>
            <span className="hidden sm:block"><SessionBadge status={session.status} /></span>
        </div>
    );
}

function Stat({ icon, label, value, note, highlight = false }) {
    return (
        <div className={'flex items-start gap-3 rounded-3xl border-[1.5px] border-black px-4 py-4 sm:px-5 ' + (highlight ? 'bg-[#B3DFDF]' : 'bg-white')}>
            <span className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ' + (highlight ? 'bg-white/70' : 'bg-[#EAF1D1]') + ' text-[#006B6B]'}>
                <Icon name={icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-700">{label}</div>
                <div className="font-display text-2xl font-bold sm:text-3xl">{value}</div>
                <div className="text-sm text-gray-700">{note}</div>
            </div>
        </div>
    );
}

function RequestRow({ request }) {
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');
    const student = request.student_profile || {};
    const parent = student.parent || {};
    const tutor = request.tutor || {};
    const photo = tutor.tutor_profile ? tutor.tutor_profile.photo_path : null;
    const payment = request.payment || null;
    const paid = payment?.status === 'paid';
    const price = payment ? payment.amount : request.rate_applied;

    const details = [
        ['Student', student.student_name || '-'],
        ['Subject', request.subject || '-'],
        ['When', formatDate(request.session_date) + ', ' + fmtTime(request.start_time)],
        ['Amount', money(price)],
    ];

    const act = async (key, url, question) => {
        if (!(await confirmAction({ details, ...question }))) return;
        setBusy(key);
        setError('');
        router.patch(url, {}, {
            preserveScroll: true,
            onError: (e) => setError(inlineError(e) || ''),
            onFinish: () => setBusy(null),
        });
    };

    const decline = () => act('decline', route('admin.sessions.cancel', request.id), {
        title: 'Decline this request?',
        message: 'The session will be cancelled and the parent and tutor notified. This can’t be undone.',
        confirmLabel: 'Yes, decline',
        cancelLabel: 'Keep request',
        danger: true,
    });
    const confirmSession = () => act('confirm', route('admin.sessions.confirm', request.id), {
        title: 'Confirm this session?',
        message: 'The parent and tutor will be told the session is confirmed.',
        confirmLabel: 'Yes, confirm',
    });
    const markPaid = () => act('paid', route('admin.payments.mark-paid', payment.id), {
        title: 'Mark this payment as paid?',
        message: 'Only do this after the money has been received. The parent and tutor will be notified.',
        confirmLabel: 'Yes, mark as paid',
    });

    return (
        <div data-focus={'session-' + request.id} className="flex flex-col gap-4 border-b border-black/30 px-4 py-4 last:border-b-0 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
                <div className="text-base sm:text-lg">
                    <span className="font-bold">{student.student_name || '-'}</span> {student.grade_level}{DOT}{request.subject}
                </div>
                <div className="text-sm text-gray-800">
                    {shortDay(request.session_date)}{DOT}{fmtTime(request.start_time)}{DOT}{typeLabel(request.session_type)}{DOT}{LOCATION_LABEL[request.location_type] || request.location_type}
                    {parent.name ? DOT + 'requested by ' + parent.name : ''}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#B3DFDF] py-0.5 pl-0.5 pr-3 text-sm">
                        {photo ? (
                            <img src={photo} alt="" className="h-6 w-6 rounded-full object-cover" />
                        ) : (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#006B6B] text-[10px] font-bold text-white">{initials(tutor.name)}</span>
                        )}
                        {tutor.name || 'Tutor'}
                    </span>
                    <span className="rounded-full bg-[#EAF1D1] px-3 py-0.5 text-sm font-semibold">{money(price)}</span>
                    <PaymentBadge status={payment?.status} />
                </div>
                <InlineError message={error} className="mt-2" />
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <Button variant="dangerOutline" icon="close" busy={busy === 'decline'} busyLabel="Declining..." disabled={busy !== null} onClick={decline}>
                    Decline
                </Button>
                {paid ? (
                    <Button icon="check" busy={busy === 'confirm'} busyLabel="Confirming..." disabled={busy !== null} onClick={confirmSession}>
                        Confirm
                    </Button>
                ) : payment ? (
                    <Button variant="soft" icon="wallet" busy={busy === 'paid'} busyLabel="Saving..." disabled={busy !== null} onClick={markPaid}>
                        Mark paid
                    </Button>
                ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm text-gray-600">
                        <Icon name="info" className="h-4 w-4" />No payment on record, so it can&rsquo;t be marked paid
                    </span>
                )}
            </div>
        </div>
    );
}

export default function Dashboard({ todaySessions = [], upcoming = [], pendingRequests = [], stats = {} }) {
    const [showAllToday, setShowAllToday] = useState(false);
    const { auth, errors = {} } = usePage().props;
    const firstName = (auth?.user?.name || '').split(' ')[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const requestCount = pendingRequests.length;

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    title={greeting + (firstName ? ', ' + firstName : '')}
                    subtitle={todayLabel + DOT + todaySessions.length + ' ' + (todaySessions.length === 1 ? 'session' : 'sessions') + ' today' + DOT + requestCount + ' ' + (requestCount === 1 ? 'request' : 'requests') + ' waiting'}
                />
            }
        >
            <Head title="Admin Dashboard" />

            <div className={PAGE}>
                <InlineError message={errors.session} />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                    <Stat highlight icon="wallet" label="Revenue this month" value={money(stats.revenueMonth)} note={money(stats.pendingAmount) + ' unpaid'} />
                    <Stat icon="child" label="Active students" value={stats.activeStudents || 0} note={'of ' + (stats.totalStudents || 0) + ' total' + DOT + (stats.newStudents || 0) + ' new this month'} />
                    <Stat icon="users" label="Verified tutors" value={stats.activeTutors || 0} note={(stats.awaitingTutors || 0) + ' awaiting verification'} />
                    <Stat icon="calendar" label="Sessions this week" value={stats.sessionsThisWeek || 0} note={(stats.weekPending || 0) + ' still pending'} />
                </div>
                <p className="-mt-2 text-xs text-gray-600">Active students have a session coming up or in the last 30 days. Revenue leaves out refunds.</p>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <Card
                        title={'Pending requests' + DOT + requestCount}
                        subtitle="A session can only be confirmed after its payment is marked as paid."
                        bodyClass=""
                        className="xl:col-span-2"
                    >
                        {requestCount === 0 ? (
                            <EmptyState icon="checkCircle" title="No requests waiting">New bookings appear here.</EmptyState>
                        ) : (
                            pendingRequests.map((request) => <RequestRow key={request.id} request={request} />)
                        )}
                    </Card>

                    <Card
                        title={'Today’s sessions' + DOT + todaySessions.length}
                        subtitle="All tutors"
                        className="xl:col-span-2"
                        bodyClass=""
                        action={<Button href={route('admin.schedule.index')} variant="secondary" size="sm" icon="calendar">Schedule</Button>}
                    >
                        {todaySessions.length === 0 ? (
                            <>
                                <p className="px-4 py-4 text-gray-800 sm:px-6">
                                    No sessions today.{upcoming.length > 0 && <span className="font-semibold"> Coming up next:</span>}
                                </p>
                                {upcoming.map((session) => <SessionLine key={session.id} session={session} showDay />)}
                            </>
                        ) : (
                            <>
                                {(showAllToday ? todaySessions : todaySessions.slice(0, TODAY_LIMIT)).map((session) => <SessionLine key={session.id} session={session} />)}
                                {todaySessions.length > TODAY_LIMIT && (
                                    <button type="button" onClick={() => setShowAllToday(!showAllToday)} className="w-full border-t border-black/15 px-4 py-3 text-left text-sm font-semibold text-[#006B6B] hover:bg-gray-50 sm:px-6">
                                        {showAllToday ? 'Show less' : 'Show ' + (todaySessions.length - TODAY_LIMIT) + ' more'}
                                    </button>
                                )}
                            </>
                        )}
                        <div className="border-t border-black/15 px-4 py-3 sm:px-6">
                            <Link href={route('admin.sessions.index')} className="inline-flex items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline">
                                All sessions<Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                            </Link>
                        </div>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
