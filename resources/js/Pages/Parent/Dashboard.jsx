import { teacherName } from '@/utils/teacherName';
import { confirmAction } from '@/Components/ConfirmDialog';
import JoinButton from '@/Components/JoinButton';
import SessionProgress from '@/Components/SessionProgress';
import CancelBooking from '@/Components/CancelBooking';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { useFocus } from '@/focus';
import { formatDate, fmtTime, fmtTimeRange, moneyExact, initials, PAYMENT_STATUS_LABEL } from '@/utils/format';
import Modal from '@/Components/Modal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';


const LOCATION_LABEL = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };

const STATUS_STYLES = {
    pending: 'bg-white text-gray-700',
    confirmed: 'bg-[#EAF1D1] text-gray-800',
    completed: 'bg-[#EAF1D1] text-gray-800',
    cancelled: 'bg-red-100 text-red-700',
};

const RESERVE_NOTE = 'A session is reserved for your child once it is paid.';
const STATUS_LABEL = { pending: 'Booked', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
const PAYMENT_STYLES = {
    pending: 'bg-[#FBE7A6] text-[#6B4E00]',
    paid: 'bg-[#BFEBC4] text-[#1D4A22]',
    failed: 'bg-red-100 text-red-700',
};

const LOCATION_ICON = { onsite: 'home', home: 'pin', online: 'video', online_1on1: 'video' };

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
    if (!date) return { wd: '', day: '', mon: '' };
    return { wd: date.toLocaleDateString('en-US', { weekday: 'short' }), day: date.getDate(), mon: date.toLocaleDateString('en-US', { month: 'short' }) };
}

function fullDate(value) {
    const date = toDate(value);
    return date ? date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '';
}

function Badge({ children, className = '' }) {
    return (
        <span className={'inline-flex items-center whitespace-nowrap rounded-full border border-black/30 px-2.5 py-0.5 text-xs font-semibold ' + className}>
            {children}
        </span>
    );
}

function Card({ title, subtitle, action, children, className = '' }) {
    return (
        <section className={'overflow-hidden rounded-3xl border-[1.5px] border-black bg-white ' + className}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/30 bg-[#B3DFDF] px-4 py-4 sm:px-6">
                <div className="min-w-0">
                    <h3 className="font-display text-xl font-bold sm:text-2xl">{title}</h3>
                    {subtitle && <p className="text-sm text-gray-700">{subtitle}</p>}
                </div>
                {action}
            </div>
            {children}
        </section>
    );
}

function SessionRow({ session, showChild, onDetails }) {
    const day = dayParts(session.session_date);
    const label = LOCATION_LABEL[session.location_type] || session.location_type;
    const paymentStatus = session.payment?.status || 'pending';
    const tutor = session.tutor?.name ? teacherName(session.tutor.name) : 'Tutor';
    const who = showChild ? session.student_profile?.student_name : null;

    return (
        <div data-focus={'session-' + session.id} className="flex gap-3 border-b border-black/15 px-4 py-4 last:border-b-0 sm:gap-4 sm:px-6">
            <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border-[1.5px] border-black bg-[#FBF4DC] leading-tight sm:w-16">
                <span className="text-xs uppercase tracking-wide text-gray-700">{day.wd}</span>
                <span className="font-display text-xl font-bold">{day.day}</span>
                <span className="text-[11px] text-gray-600">{day.mon}</span>
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <div className="min-w-0">
                        <div className="font-semibold leading-snug">{session.subject}{who ? ' · ' + who : ''}</div>
                        <div className="text-sm text-gray-700">
                            {fmtTime(session.start_time)} &ndash; {fmtTime(session.end_time)} &middot; {tutor}
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-black/40 bg-white px-2.5 py-0.5 text-xs">
                        <Icon name={LOCATION_ICON[session.location_type] || 'pin'} className="h-3.5 w-3.5" /> {label}
                    </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge className={STATUS_STYLES[session.status] || STATUS_STYLES.pending}>{STATUS_LABEL[session.status] || session.status}</Badge>
                    <Badge className={PAYMENT_STYLES[paymentStatus] || PAYMENT_STYLES.pending}>{PAYMENT_STATUS_LABEL[paymentStatus] || paymentStatus}</Badge>
                    <SessionProgress session={session} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <JoinButton session={session} />
                    {paymentStatus !== 'paid' && session.status !== 'cancelled' && (
                        <Button size="sm" icon="card" href={route('parent.billing.index', session.payment?.id ? { focus: 'payment-' + session.payment.id } : {})} className="!min-h-[32px] !py-1">Pay now</Button>
                    )}
                    <Button variant="secondary" size="sm" icon="info" className="!min-h-[32px] !py-1" onClick={() => onDetails(session)}>Details</Button>
                    <Link
                        href={route('messages.store')}
                        method="post"
                        data={{ session_id: session.id }}
                        as="button"
                        className="inline-flex min-h-[32px] items-center gap-1 px-1 text-sm font-medium text-[#006B6B] hover:underline"
                    >
                        <Icon name="chat" className="h-4 w-4" /> Message tutor
                    </Link>
                    {session.status === 'pending' && paymentStatus !== 'paid' && (
                        <CancelBooking sessionId={session.id} summary={session.subject + ' · ' + formatDate(session.session_date) + ' · ' + fmtTime(session.start_time)} />
                    )}
                </div>
            </div>
        </div>
    );
}

function SessionModal({ session, onClose }) {
    const tutor = session?.tutor || {};
    const profile = tutor.tutor_profile || null;
    const online = session ? ['online', 'online_1on1'].includes(session.location_type) : false;
    const label = session ? LOCATION_LABEL[session.location_type] || session.location_type : '';
    const paymentStatus = session?.payment?.status || 'pending';

    return (
        <Modal show={Boolean(session)} onClose={onClose} maxWidth="lg">
            {session && (
                <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h3 className="font-display text-2xl font-bold">{session.subject}</h3>
                            <p className="text-sm text-gray-700">{session.student_profile?.student_name}</p>
                        </div>
                        <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 rounded-full p-2 hover:bg-black/5">
                            <Icon name="close" className="h-5 w-5" strokeWidth={2} />
                        </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] p-4">
                        {profile?.photo_path ? (
                            <img src={profile.photo_path} alt={tutor.name} className="h-16 w-16 shrink-0 rounded-xl border border-black/40 object-cover sm:h-20 sm:w-20" />
                        ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#006B6B] text-xl font-bold text-white sm:h-20 sm:w-20">{initials(tutor.name)}</div>
                        )}
                        <div className="min-w-0 flex-1 text-sm text-gray-800">
                            <div className="text-lg font-semibold text-gray-900">{teacherName(tutor.name)}</div>
                            <div className="flex items-center gap-1.5"><Icon name="calendar" className="h-4 w-4" /> {fullDate(session.session_date)}</div>
                            <div className="flex items-center gap-1.5"><Icon name="clock" className="h-4 w-4" /> {fmtTime(session.start_time)} &ndash; {fmtTime(session.end_time)}</div>
                            <div className="flex items-center gap-1.5"><Icon name={LOCATION_ICON[session.location_type] || 'pin'} className="h-4 w-4" /> {label}</div>
                        </div>
                        {profile?.id && (
                            <Button variant="soft" size="sm" href={route('tutors.show', profile.id)}>View profile</Button>
                        )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                        <Badge className={STATUS_STYLES[session.status] || STATUS_STYLES.pending}>{STATUS_LABEL[session.status] || session.status}</Badge>
                        <Badge className={PAYMENT_STYLES[paymentStatus] || PAYMENT_STYLES.pending}>{PAYMENT_STATUS_LABEL[paymentStatus] || paymentStatus}</Badge>
                    </div>

                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-[#B3DFDF] px-4 py-3 text-sm text-gray-800">
                        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                            {paymentStatus !== 'paid'
                                ? RESERVE_NOTE + ' Pay for it in Billing.'
                                : online
                                    ? (session.meeting_url || session.room_code
                                        ? 'Use the Join button on your dashboard when the session starts.'
                                        : 'Your tutor will add the meeting link before the session.')
                                    : 'Please arrive 10 minutes before the scheduled session.'}
                        </span>
                    </p>

                    <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                        <Button variant="secondary" onClick={onClose}>Close</Button>
                        {paymentStatus !== 'paid' && session.status !== 'cancelled' && (
                            <Button icon="card" href={route('parent.billing.index')}>Go to Billing</Button>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
}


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
                    className={'flex h-10 w-9 items-center justify-center transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] motion-reduce:transition-none ' + (n <= shown ? 'text-[#E8A317]' : 'text-gray-300')}
                >
                    <Icon name="star" className="h-7 w-7 fill-current" strokeWidth={1.4} />
                </button>
            ))}
        </div>
    );
}

function Stars({ rating }) {
    return (
        <span className="inline-flex items-center gap-0.5" role="img" aria-label={'Rated ' + rating + ' of 5'} title={'You rated ' + rating + ' of 5'}>
            {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" className={'h-4 w-4 fill-current ' + (n <= rating ? 'text-[#E8A317]' : 'text-gray-300')} strokeWidth={1.4} />)}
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
                ['Rating', rating + ' of 5 (' + RATING_WORDS[rating] + ')'],
                ...(comment.trim() ? [['Comment', comment.trim().length > 60 ? comment.trim().slice(0, 57) + '\u2026' : comment.trim()]] : []),
            ],
            confirmLabel: 'Yes, submit review',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.post(route('parent.sessions.review', session.id), { rating, comment }, {
            preserveScroll: true,
            onError: (errors) => setError(errors.review || errors.rating || errors.comment || errors.session || 'Your review couldn’t be sent. Please try again.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Tag className="border-b border-black/20 px-4 py-4 last:border-b-0 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="font-semibold">{session.subject} &middot; {tutor}</div>
                    <div className="text-sm text-gray-700">{who ? who + ' \u00B7 ' : ''}{formatDate(session.session_date)} &middot; {fmtTime(session.start_time)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
                        className="w-full min-w-0 flex-1 basis-full rounded-2xl border-[1.5px] border-black bg-white px-4 py-2 text-base focus:border-black focus:ring-0"
                    />
                    <Button icon="send" busy={busy} busyLabel="Sending..." onClick={send}>Send review</Button>
                    <Button variant="secondary" onClick={() => { setRating(0); setComment(''); }}>Cancel</Button>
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
        <li data-focus={'session-' + session.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-black/15 px-4 py-3 last:border-b-0 sm:px-6">
            <div className="min-w-0">
                <div className="font-semibold">{session.subject} &middot; {session.tutor?.name ? teacherName(session.tutor.name) : 'Tutor'}</div>
                <div className="text-sm text-gray-700">{who ? who + ' \u00B7 ' : ''}{formatDate(session.session_date)} &middot; {fmtTimeRange(session.start_time, session.end_time)}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {session.review && <Stars rating={Number(session.review.rating)} />}
                <Badge className={label.className}>{label.text}</Badge>
                <Button variant="secondary" size="sm" icon="refresh" className="!min-h-[32px] !py-1" href={route('parent.booking.create', { again: session.id })}>Book again</Button>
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
            <div className="flex items-start justify-between gap-3 border-b border-[#E8A317]/60 bg-[#FBE7A6] px-4 py-4 sm:px-6">
                <div>
                    <h3 className="font-display text-xl font-bold sm:text-2xl">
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
                <Button variant="soft" size="sm" icon="trend" href={route('parent.progress.index')}>Open Progress</Button>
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
            <div className="border-b border-black/30 bg-[#B3DFDF] px-4 py-4 sm:px-6">
                <h3 className="font-display text-xl font-bold sm:text-2xl">Session history</h3>
                <p className="text-sm text-gray-700">Past and cancelled sessions, newest first</p>
            </div>
            <ul>{shown.map((s) => <HistoryRow key={s.id} session={s} />)}</ul>
            {history.length > HISTORY_PREVIEW && (
                <div className="border-t border-black/20 px-4 py-3 sm:px-6">
                    <button type="button" onClick={() => setShowAll((v) => !v)} className="text-sm font-medium text-[#006B6B] hover:underline">
                        {showAll ? 'Show fewer' : 'Show all ' + history.length + ' sessions'}
                    </button>
                </div>
            )}
        </section>
    );
}

export default function Dashboard({ sessions = [], students = [], latestNote = null }) {
    const { auth } = usePage().props;
    const [selected, setSelected] = useState(null);
    const [showAllUpcoming, setShowAllUpcoming] = useState(false);
    const focus = useFocus();

    const firstName = (auth?.user?.name || '').split(' ')[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    const student = students[0] || null;
    const manyChildren = students.length > 1;
    const studentName = student?.student_name || sessions[0]?.student_profile?.student_name || 'Your child';

    const today = startOfToday();
    const weekOffset = (today.getDay() + 6) % 7;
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

    // Same total as Billing: the payment amount (tips included) of every unpaid, not-cancelled booking.
    const live = sessions.filter((s) => s.status !== 'cancelled');
    const unpaid = live.filter((s) => (s.payment?.status || 'pending') === 'pending');
    const due = unpaid.reduce((sum, s) => sum + Number(s.payment?.amount ?? s.rate_applied ?? 0), 0);

    const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const lessons = leftThisWeek.length + (leftThisWeek.length === 1 ? ' lesson' : ' lessons');
    const heroTitle = leftThisWeek.length === 0
        ? 'No more lessons this week.'
        : manyChildren
            ? 'Your children have ' + lessons + ' left this week.'
            : studentName + ' has ' + lessons + ' left this week.';
    const nextDay = next ? Math.round((toDate(next.session_date) - today) / 86400000) : null;
    const nextWhen = nextDay === 0 ? 'today' : nextDay === 1 ? 'tomorrow' : 'on ' + fullDate(next?.session_date);
    const heroText = next
        ? 'Next: ' + next.subject + (manyChildren && next.student_profile?.student_name ? ' for ' + next.student_profile.student_name : '') + ' with ' + (next.tutor?.name ? teacherName(next.tutor.name) : 'your tutor') + ', ' + nextWhen + ' at ' + fmtTime(next.start_time) + '.'
        : 'Book a session to get started.';
    const childLine = manyChildren
        ? students.map((c) => c.student_name).join(', ')
        : studentName + (student?.grade_level ? ' · ' + student.grade_level : '');

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">
                        {greeting}{firstName ? ', ' + firstName : ''}
                    </h1>
                    <p className="text-gray-800">Here&rsquo;s what&rsquo;s happening with {manyChildren ? 'your children' : 'your child'} today.</p>
                </div>
            }
        >
            <Head title="Parent Dashboard" />

            <div className="px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                <section className="rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-sm text-gray-800">{todayLabel}</p>
                            <h2 className="mt-1 font-display text-2xl font-bold text-gray-900 sm:text-3xl">{heroTitle}</h2>
                            <p className="mt-2 text-gray-800">{heroText}</p>
                        </div>
                        <Button size="lg" icon="calendarPlus" href={route('parent.booking.create')} className="w-full sm:w-auto">Book a session</Button>
                    </div>
                </section>

                <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
                    <div className="min-w-0 space-y-6">
                        <Card title="Upcoming sessions" subtitle={childLine}>
                            {upcoming.length === 0 ? (
                                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6">
                                    <p className="text-sm text-gray-800">No upcoming sessions yet.</p>
                                    <Button variant="soft" size="sm" icon="plus" href={route('parent.booking.create')}>Book one</Button>
                                </div>
                            ) : (
                                shownUpcoming.map((s) => <SessionRow key={s.id} session={s} showChild={manyChildren} onDetails={setSelected} />)
                            )}
                            {upcoming.length > UPCOMING_PREVIEW && (
                                <div className="border-t border-black/20 px-4 py-3 text-center sm:px-6">
                                    <Button variant="ghost" size="sm" icon={showAllUpcoming ? 'chevronDown' : 'chevronDown'} className="text-[#006B6B]" onClick={() => setShowAllUpcoming((v) => !v)}>
                                        {showAllUpcoming ? 'Show fewer' : 'Show ' + (upcoming.length - UPCOMING_PREVIEW) + ' more'}
                                    </Button>
                                </div>
                            )}
                        </Card>

                        {history.length > 0 && <SessionHistory history={history} />}
                    </div>

                    {/* Sidebar: stays in view while the sessions scroll on big screens. */}
                    <aside className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:sticky lg:top-24 lg:grid-cols-1">
                        <section className="rounded-3xl border-[1.5px] border-black bg-white p-5">
                            {live.length === 0 ? (
                                <div className="flex items-center gap-3 text-sm text-gray-700">
                                    <Icon name="wallet" className="h-6 w-6 text-[#006B6B]" /> No payments yet.
                                </div>
                            ) : (
                                <>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 text-sm text-gray-700"><Icon name="wallet" className="h-5 w-5 text-[#006B6B]" /> Balance</span>
                                        <Badge className={due > 0 ? 'bg-[#FBE7A6] text-[#6B4E00]' : 'bg-[#BFEBC4] text-[#1D4A22]'}>
                                            {due > 0 ? unpaid.length + ' unpaid' : 'Fully paid'}
                                        </Badge>
                                    </div>
                                    <div className="mt-1 font-display text-3xl font-bold">{moneyExact(due)}</div>
                                    {due > 0 && <p className="mt-1 text-xs text-gray-700">{RESERVE_NOTE}</p>}
                                    <Button variant={due > 0 ? 'primary' : 'secondary'} size="sm" icon={due > 0 ? 'card' : 'receipt'} href={route('parent.billing.index')} className="mt-3 w-full">
                                        {due > 0 ? 'Pay in Billing' : 'View billing'}
                                    </Button>
                                </>
                            )}
                        </section>

                        <NoteCard note={latestNote} />

                        {toReview.length > 0 && <div className="sm:col-span-2 lg:col-span-1"><ReviewQueue sessions={toReview} /></div>}
                    </aside>
                </div>
            </div>

            <SessionModal session={selected} onClose={() => setSelected(null)} />
        </AuthenticatedLayout>
    );
}
