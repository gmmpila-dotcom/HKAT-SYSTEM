import { teacherName } from '@/utils/teacherName';
import { confirmAction } from '@/Components/ConfirmDialog';
import JoinButton from '@/Components/JoinButton';
import SessionProgress from '@/Components/SessionProgress';
import CancelBooking from '@/Components/CancelBooking';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useFocus } from '@/focus';
import { formatDate } from '@/utils/formatDate';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const PESO = '\u20B1';

const LOCATION_LABEL = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };

const STATUS_STYLES = {
    pending: 'bg-white text-gray-700',
    confirmed: 'bg-[#EAF1D1] text-gray-800',
    completed: 'bg-[#EAF1D1] text-gray-800',
    cancelled: 'bg-red-100 text-red-700',
};

const STATUS_LABEL = { pending: 'Waiting for confirmation', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
const PAYMENT_LABEL = { pending: 'Not paid yet', paid: 'Paid', failed: 'Payment failed' };

const PAYMENT_STYLES = {
    pending: 'bg-white text-gray-700',
    paid: 'bg-[#BFEBC4] text-gray-800',
    failed: 'bg-red-100 text-red-700',
};

function money(value) {
    return PESO + Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function toDate(value) {
    if (!value) return null;
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
}

function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function dayParts(value) {
    const date = toDate(value);
    if (!date) return { wd: '', day: '' };
    return { wd: date.toLocaleDateString('en-US', { weekday: 'short' }), day: date.getDate() };
}

function fullDate(value) {
    const date = toDate(value);
    return date ? date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '';
}

function fmtTime(value) {
    if (!value) return '';
    const [h, m] = String(value).split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return hour + ':' + String(m).padStart(2, '0') + ' ' + suffix;
}

function Badge({ children, className = '' }) {
    return (
        <span className={'inline-flex items-center rounded-full border border-black/60 px-3 py-0.5 text-xs ' + className}>
            {children}
        </span>
    );
}

function Card({ title, subtitle, action, children, className = '' }) {
    return (
        <section className={'overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] ' + className}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/30 px-6 py-4">
                <div>
                    <h3 className="text-2xl" style={FONT_HEAD}>{title}</h3>
                    {subtitle && <p className="text-sm text-gray-700">{subtitle}</p>}
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}
function PillLink({ href, children, className = '' }) {
    return (
        <Link
            href={href}
            className={'inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-5 py-2 text-base hover:opacity-80 ' + className}
        >
            {children}
        </Link>
    );
}

function SessionRow({ session, onDetails }) {
    const day = dayParts(session.session_date);
    const online = ['online', 'online_1on1'].includes(session.location_type);
    const label = LOCATION_LABEL[session.location_type] || session.location_type;
    const paymentStatus = session.payment?.status || 'pending';

    return (
        <div data-focus={'session-' + session.id} className="flex flex-wrap items-center gap-4 border-b border-black/30 px-6 py-4 last:border-b-0">
            <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-[1.5px] border-black bg-white leading-tight">
                <span className="text-sm">{day.wd}</span>
                <span className="text-xl">{day.day}</span>
            </div>

            <div className="min-w-0 flex-1">
                <div className="text-lg leading-snug">{session.subject}</div>
                <div className="text-sm text-gray-800">
                    {fmtTime(session.start_time)} - {fmtTime(session.end_time)} &middot; {(session.tutor?.name ? teacherName(session.tutor.name) : 'Tutor')}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge className={STATUS_STYLES[session.status] || STATUS_STYLES.pending}>{STATUS_LABEL[session.status] || session.status}</Badge>
                    <Badge className={PAYMENT_STYLES[paymentStatus] || PAYMENT_STYLES.pending}>{PAYMENT_LABEL[paymentStatus] || paymentStatus}</Badge>
                    <Link
                        href={route('messages.store')}
                        method="post"
                        data={{ session_id: session.id }}
                        as="button"
                        className="-my-1 inline-flex min-h-[32px] items-center px-1 text-xs underline"
                    >
                        Message tutor
                    </Link>
                    {session.status === 'pending' && paymentStatus !== 'paid' && <CancelBooking sessionId={session.id} />}
                </div>
            </div>

            <div className="flex items-center gap-2">
                <span className="rounded-full border-[1.5px] border-black bg-white px-4 py-1 text-sm">{label}</span>
                <JoinButton session={session} /> <SessionProgress session={session} />
                <button
                    type="button"
                    onClick={() => onDetails(session)}
                    className="rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-4 py-1 text-sm hover:opacity-80"
                >
                    View details
                </button>
            </div>
        </div>
    );
}
function SessionModal({ session, onClose }) {
    if (!session) return null;

    const tutor = session.tutor || {};
    const profile = tutor.tutor_profile || null;
    const online = ['online', 'online_1on1'].includes(session.location_type);
    const label = LOCATION_LABEL[session.location_type] || session.location_type;
    const initials = (tutor.name || '?').split(' ').map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-start justify-between gap-4">
                    <h3 className="text-2xl" style={FONT_HEAD}>{session.subject}</h3>
                    <button type="button" onClick={onClose} aria-label="Close" className="rounded-full px-2 text-2xl leading-none hover:bg-gray-100">
                        &times;
                    </button>
                </div>

                <div className="mt-4 flex items-center gap-4 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] p-4">
                    {profile?.photo_path ? (
                        <img src={profile.photo_path} alt={tutor.name} className="h-20 w-20 shrink-0 rounded-xl border border-black/40 object-cover" />
                    ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#006B6B] text-xl font-bold text-white">{initials}</div>
                    )}
                    <div className="min-w-0 flex-1 text-sm text-gray-800">
                        <div className="text-lg font-semibold text-gray-900">{teacherName(tutor.name)}</div>
                        <div>{label}</div>
                        <div>{fmtTime(session.start_time)} - {fmtTime(session.end_time)}</div>
                        <div>{fullDate(session.session_date)}</div>
                    </div>
                    {profile?.id && (
                        <Link href={route('tutors.show', profile.id)} className="shrink-0 rounded-full bg-[#B3DFDF] px-4 py-1 text-sm hover:opacity-80">
                            View profile
                        </Link>
                    )}
                </div>

                <div className="mt-4 rounded-xl bg-[#B3DFDF] px-4 py-3 text-center text-sm text-gray-800">
                    {online
                        ? (session.meeting_url
                            ? 'Use the Join button on your dashboard when the session starts.'
                            : 'Your tutor will add the meeting link before the session.')
                        : 'Please arrive 10 minutes before the scheduled session.'}
                </div>
            </div>
        </div>
    );
}

const STAR = '\u2605';

// Clickable stars: hover to preview, click to pick. Arrow keys work too.
function StarPicker({ value, onChange, label }) {
    const [hover, setHover] = useState(0);
    const shown = hover || value;

    const onKeyDown = (event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') { event.preventDefault(); onChange(Math.min(5, (value || 0) + 1)); }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') { event.preventDefault(); onChange(Math.max(1, (value || 1) - 1)); }
    };

    return (
        <div role="radiogroup" aria-label={label} className="flex items-center" onMouseLeave={() => setHover(0)} onKeyDown={onKeyDown}>
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={value === n}
                    aria-label={n + (n === 1 ? ' star' : ' stars')}
                    tabIndex={value ? (value === n ? 0 : -1) : (n === 1 ? 0 : -1)}
                    onMouseEnter={() => setHover(n)}
                    onFocus={() => setHover(0)}
                    onClick={() => onChange(n)}
                    className={'h-10 w-9 text-3xl leading-none transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] motion-reduce:transition-none ' + (n <= shown ? 'text-[#E8A317]' : 'text-gray-300')}
                >
                    {STAR}
                </button>
            ))}
        </div>
    );
}

function Stars({ rating }) {
    return (
        <span className="whitespace-nowrap text-lg tracking-wide" aria-label={'Rated ' + rating + ' of 5'} title={'You rated ' + rating + ' of 5'}>
            <span className="text-[#E8A317]">{STAR.repeat(rating)}</span>
            <span className="text-gray-300">{STAR.repeat(5 - rating)}</span>
        </span>
    );
}

const RATING_WORDS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' };

function ReviewItem({ session, as: Tag = 'li' }) {
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const who = session.student_profile?.student_name;
    const tutor = session.tutor?.name ? teacherName(session.tutor.name) : 'Tutor';

    const send = async () => {
        const yes = await confirmAction({
            title: 'Submit your review?',
            message: 'Reviews can\u2019t be changed after you send them.',
            details: [
                ['Session', session.subject + ' with ' + tutor],
                ['Rating', '\u2605'.repeat(rating) + ' (' + rating + ' of 5)'],
                ...(comment.trim() ? [['Comment', comment.trim().length > 60 ? comment.trim().slice(0, 57) + '\u2026' : comment.trim()]] : []),
            ],
            confirmLabel: 'Yes, submit review',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.post(route('parent.sessions.review', session.id), { rating, comment }, {
            preserveScroll: true,
            onError: (errors) => setError(errors.rating || errors.comment || errors.session || 'Your review couldn’t be sent. Please try again.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Tag className="border-b border-black/20 px-6 py-4 last:border-b-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="font-semibold">{session.subject} &middot; {tutor}</div>
                    <div className="text-sm text-gray-700">{who ? who + ' \u00B7 ' : ''}{formatDate(session.session_date)} &middot; {fmtTime(session.start_time)}</div>
                </div>
                <div className="flex items-center gap-3">
                    <StarPicker value={rating} onChange={setRating} label={'Rate ' + session.subject + ' with ' + tutor} />
                    {rating > 0 && <span className="w-20 text-sm text-gray-800">{RATING_WORDS[rating]}</span>}
                </div>
            </div>
            {rating > 0 && (
                <div className="mt-3 flex flex-wrap items-start gap-2">
                    <label className="sr-only" htmlFor={'review-' + session.id}>Comment for {tutor}</label>
                    <textarea
                        id={'review-' + session.id}
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        maxLength={1000}
                        rows={2}
                        placeholder="What went well? (optional)"
                        className="min-w-[220px] flex-1 rounded-2xl border-[1.5px] border-black bg-white px-4 py-2 text-base focus:border-black focus:ring-0"
                    />
                    <button type="button" disabled={busy} onClick={send} className="rounded-xl border-[1.5px] border-black bg-[#006B6B] px-5 py-2 font-medium text-white hover:opacity-90 disabled:opacity-60">
                        {busy ? 'Sending...' : 'Send review'}
                    </button>
                    <button type="button" onClick={() => { setRating(0); setComment(''); }} className="rounded-xl border-[1.5px] border-black bg-white px-4 py-2">
                        Cancel
                    </button>
                </div>
            )}
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </Tag>
    );
}

// One clear label for a past session, instead of two separate status and payment badges.
function historyLabel(session) {
    const payment = session.payment || {};
    if (session.status === 'cancelled') {
        if (payment.status !== 'paid') return { text: 'Cancelled', className: 'bg-red-100 text-red-800' };
        return payment.refunded_at
            ? { text: 'Cancelled \u00B7 refunded', className: 'bg-red-100 text-red-800' }
            : { text: 'Cancelled \u00B7 refund due', className: 'bg-[#FBE7A6] text-[#6B4E00]' };
    }
    if (session.status === 'completed') {
        return payment.status === 'paid'
            ? { text: 'Completed', className: 'bg-[#BFEBC4] text-[#1D4A22]' }
            : { text: 'Completed \u00B7 unpaid', className: 'bg-[#FBE7A6] text-[#6B4E00]' };
    }
    // Pending or confirmed, but the date has passed: the session didn't happen.
    return { text: 'Not held', className: 'bg-gray-200 text-gray-800' };
}

function HistoryRow({ session }) {
    const label = historyLabel(session);
    const who = session.student_profile?.student_name;

    return (
        <li data-focus={'session-' + session.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-black/20 px-6 py-3 last:border-b-0">
            <div className="min-w-0">
                <div className="font-semibold">{session.subject} &middot; {session.tutor?.name ? teacherName(session.tutor.name) : 'Tutor'}</div>
                <div className="text-sm text-gray-700">{who ? who + ' \u00B7 ' : ''}{formatDate(session.session_date)} &middot; {fmtTime(session.start_time)} - {fmtTime(session.end_time)}</div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                {session.review && <Stars rating={Number(session.review.rating)} />}
                <span className={'whitespace-nowrap rounded-full border border-black/40 px-3 py-0.5 text-sm ' + label.className}>{label.text}</span>
            </div>
        </li>
    );
}

// One review at a time. After a review is sent the page reloads and the next one shows.
function ReviewQueue({ sessions }) {
    const [index, setIndex] = useState(0);
    if (sessions.length === 0) return null;
    const at = index % sessions.length;
    const session = sessions[at];

    return (
        <section className="overflow-hidden rounded-3xl border-[2px] border-[#E8A317] bg-white">
            <div className="flex items-start justify-between gap-3 border-b border-[#E8A317]/60 bg-[#FBE7A6] px-6 py-4">
                <div>
                    <h3 className="text-2xl" style={FONT_HEAD}>
                        {sessions.length === 1 ? '1 session to review' : sessions.length + ' sessions to review'}
                    </h3>
                    <p className="text-sm text-[#6B4E00]">
                        {sessions.length > 1 ? (at + 1) + ' of ' + sessions.length + '. ' : ''}Tap a star to rate.
                    </p>
                </div>
                {sessions.length > 1 && (
                    <button type="button" onClick={() => setIndex(at + 1)} className="shrink-0 rounded-full border border-[#6B4E00]/50 bg-white px-3 py-1 text-sm text-[#6B4E00] hover:bg-[#FFF8DC]">
                        Skip
                    </button>
                )}
            </div>
            <ReviewItem key={session.id} session={session} as="div" />
        </section>
    );
}

function NoteCard({ note }) {
    return (
        <Card title="Latest from tutors">
            <div className="space-y-3 p-5">
                {note ? (
                    <>
                        <div className="rounded-2xl border border-black/40 bg-white px-4 py-3">
                            <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-gray-900">
                                {note.subject ? '“' + note.subject + '” — ' : ''}{note.note}
                            </p>
                            <p className="mt-2 text-xs text-gray-600">
                                {(note.tutor ? teacherName(note.tutor) : 'Tutor') + (note.date ? ' · ' + formatDate(note.date) : '')}
                            </p>
                        </div>
                        {note.photos.length > 0 && (
                            <Link href={route('parent.progress.gallery')} className="flex gap-2" aria-label="Open the photo gallery">
                                {note.photos.map((src, i) => {
                                    const extra = note.photoCount - note.photos.length;
                                    const last = i === note.photos.length - 1 && extra > 0;
                                    return (
                                        <span key={src} className="relative block h-16 w-20 overflow-hidden rounded-xl border border-black/30 bg-white">
                                            <img src={src} alt="" className="h-full w-full object-cover" />
                                            {last && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-semibold text-white">+{extra}</span>}
                                        </span>
                                    );
                                })}
                            </Link>
                        )}
                    </>
                ) : (
                    <p className="text-sm text-gray-800">Notes and photos from tutors appear here after each session.</p>
                )}
                <PillLink href={route('parent.progress.index')} className="px-4 py-1 text-sm">Open Progress</PillLink>
            </div>
        </Card>
    );
}

const UPCOMING_PREVIEW = 4;
const HISTORY_PREVIEW = 8;

function SessionHistory({ history }) {
    const [showAll, setShowAll] = useState(false);
    const focus = useFocus();

    // A notification about an older session opens the full list so it can be shown.
    useEffect(() => {
        if (history.slice(HISTORY_PREVIEW).some((s) => 'session-' + s.id === focus)) setShowAll(true);
    }, [focus]);
    const shown = showAll ? history : history.slice(0, HISTORY_PREVIEW);

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="border-b border-black/30 bg-[#B3DFDF] px-6 py-4">
                <h3 className="text-2xl" style={FONT_HEAD}>Session History</h3>
                <p className="text-sm text-gray-700">Past and cancelled sessions, newest first</p>
            </div>
            <ul>{shown.map((s) => <HistoryRow key={s.id} session={s} />)}</ul>
            {history.length > HISTORY_PREVIEW && (
                <div className="border-t border-black/20 px-6 py-3">
                    <button type="button" onClick={() => setShowAll((v) => !v)} className="text-sm font-medium text-[#006B6B] hover:underline">
                        {showAll ? 'Show fewer' : 'Show all ' + history.length + ' sessions'}
                    </button>
                </div>
            )}
        </section>
    );
}

export default function Dashboard({ sessions = [], students = [], latestNote = null, flashStatus }) {
    const { auth } = usePage().props;
    const [selected, setSelected] = useState(null);
    const [showAllUpcoming, setShowAllUpcoming] = useState(false);
    const focus = useFocus();

    const firstName = (auth?.user?.name || '').split(' ')[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';

    const student = students[0] || null;
    const studentName = student?.student_name || sessions[0]?.student_profile?.student_name || 'Your child';

    const today = startOfToday();
    const weekOffset = (today.getDay() + 6) % 7;
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekOffset);
    const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekOffset + 7);

    const sortKey = (s) => String(s.session_date).slice(0, 10) + ' ' + String(s.start_time);
    const upcoming = sessions
        .filter((s) => ['pending', 'confirmed'].includes(s.status) && toDate(s.session_date) >= today)
        .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    const history = sessions.filter((s) => !upcoming.includes(s));
    const toReview = history.filter((s) => s.status === 'completed' && !s.review);
    // Only lessons still to come this week (finished ones are not counted).
    const leftThisWeek = upcoming.filter((s) => toDate(s.session_date) < weekEnd);
    const next = upcoming[0] || null;
    const shownUpcoming = showAllUpcoming ? upcoming : upcoming.slice(0, UPCOMING_PREVIEW);

    // A notification about a later session opens "Show more" so it can be shown.
    useEffect(() => {
        if (upcoming.slice(UPCOMING_PREVIEW).some((s) => 'session-' + s.id === focus)) setShowAllUpcoming(true);
    }, [focus]);

    const live = sessions.filter((s) => s.status !== 'cancelled');
    const due = live
        .filter((s) => (s.payment?.status || 'pending') === 'pending')
        .reduce((sum, s) => sum + Number(s.rate_applied || 0), 0);

    const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const heroTitle = leftThisWeek.length > 0
        ? studentName + ' has ' + leftThisWeek.length + (leftThisWeek.length === 1 ? ' lesson' : ' lessons') + ' left this week.'
        : 'No more lessons this week.';
    const nextDay = next ? Math.round((toDate(next.session_date) - today) / 86400000) : null;
    const nextWhen = nextDay === 0 ? 'today' : nextDay === 1 ? 'tomorrow' : 'on ' + fullDate(next?.session_date);
    const heroText = next
        ? 'Next: ' + next.subject + ' with ' + (next.tutor?.name ? teacherName(next.tutor.name) : 'your tutor') + ', ' + nextWhen + ' at ' + fmtTime(next.start_time) + '.'
        : 'Book a session to get started.';
    const childLine = students.length > 1
        ? students.map((c) => c.student_name).join(', ')
        : studentName + (student?.grade_level ? ' - ' + student.grade_level : '');

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-2xl font-bold text-gray-900" style={FONT_HEAD}>
                        {greeting}{firstName ? ', ' + firstName : ''}
                    </h1>
                    <p className="text-lg text-gray-800">Welcome back, here's what's happening with your child today.</p>
                </div>
            }
        >
            <Head title="Parent Dashboard" />

            <div className="px-6 pb-12 pt-6 sm:px-8">
                {flashStatus === 'session-booked' && (
                    <div className="mb-6 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-4 text-sm font-medium text-gray-800">
                        Session booked. Waiting for admin review.
                    </div>
                )}
                {flashStatus === 'booking-cancelled' && (
                    <div className="mb-6 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-4 text-sm font-medium text-gray-800">
                        Booking cancelled. The tutor and the admin have been told.
                    </div>
                )}

                <section className="rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-gray-800">{todayLabel}</p>
                            <h2 className="mt-1 text-3xl font-bold text-gray-900">{heroTitle}</h2>
                            <p className="mt-2 text-gray-800">{heroText}</p>
                        </div>
                        <PillLink href={route('parent.booking.create')}>Book a new session</PillLink>
                    </div>
                </section>

                <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
                    <div className="min-w-0 space-y-6">
                        <Card title="Upcoming Sessions" subtitle={childLine}>
                            {upcoming.length === 0 ? (
                                <p className="px-6 py-5 text-sm text-gray-800">No upcoming sessions yet.</p>
                            ) : (
                                shownUpcoming.map((s) => <SessionRow key={s.id} session={s} onDetails={setSelected} />)
                            )}
                            {upcoming.length > UPCOMING_PREVIEW && (
                                <div className="border-t border-black/30 px-6 py-3 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setShowAllUpcoming((v) => !v)}
                                        className="rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-4 py-1 text-sm hover:opacity-80"
                                    >
                                        {showAllUpcoming ? 'Show fewer' : 'Show ' + (upcoming.length - UPCOMING_PREVIEW) + ' more'}
                                    </button>
                                </div>
                            )}
                        </Card>

                        {history.length > 0 && <SessionHistory history={history} />}
                    </div>

                    {/* Sidebar: stays in view while the sessions scroll on big screens. */}
                    <aside className="space-y-6 lg:sticky lg:top-24">
                        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] p-4">
                            <div className="rounded-2xl border border-black/60 bg-white p-4">
                                {live.length === 0 ? (
                                    <p className="text-sm text-gray-700">No payments yet.</p>
                                ) : (
                                    <>
                                        <Badge className={due > 0 ? 'bg-[#FBE7A6] text-[#6B4E00]' : 'bg-[#BFEBC4]'}>
                                            {due > 0 ? 'Payment due' : 'Fully paid'}
                                        </Badge>
                                        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                                            <div className="text-2xl" style={FONT_HEAD}>{money(due)} Balance</div>
                                            <Link
                                                href={route('parent.billing.index')}
                                                className="rounded-full border border-black bg-[#EAF1D1] px-4 py-1 text-sm hover:opacity-80"
                                            >
                                                View billing
                                            </Link>
                                        </div>
                                    </>
                                )}
                            </div>
                        </section>

                        <NoteCard note={latestNote} />

                        <ReviewQueue sessions={toReview} />
                    </aside>
                </div>
            </div>

            <SessionModal session={selected} onClose={() => setSelected(null)} />
        </AuthenticatedLayout>
    );
}