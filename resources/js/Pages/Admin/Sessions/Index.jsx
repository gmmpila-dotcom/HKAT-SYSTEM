import { useState } from 'react';
import { confirmAction } from '@/Components/ConfirmDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { formatDate } from '@/utils/formatDate';

const FLASH_BANNERS = {
    'payment-marked-paid': 'Payment marked as paid.',
    'session-confirmed': 'Session confirmed.',
    'session-completed': 'Session completed.',
    'session-cancelled': 'Session cancelled.',
    'payment-refunded': 'Refund recorded. The parent was notified.',
};

function studentKey(s) {
    return String((s.student_profile && s.student_profile.id) || s.student_profile_id || 'none');
}

function groupSessions(list) {
    const order = [];
    const byStudent = {};
    list.forEach((s) => {
        const k = studentKey(s);
        if (!byStudent[k]) { byStudent[k] = []; order.push(k); }
        byStudent[k].push(s);
    });
    return order.flatMap((k) => byStudent[k]);
}

const firstOfGroup = (s, i, arr) => i === 0 || studentKey(arr[i - 1]) !== studentKey(s);
const STATUS_DOT = {
    completed: 'text-green-800 before:bg-green-600',
    confirmed: 'text-teal-800 before:bg-teal-600',
    pending: 'text-gray-700 before:bg-gray-500',
    cancelled: 'text-red-700 before:bg-red-600',
};
const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' };
const PAYMENT_LABEL = { pending: 'Unpaid', paid: 'Paid', failed: 'Failed' };

function clock(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
}

// Has the session's end time already passed? (Times are Manila time.)
function isPast(s) {
    const end = new Date(String(s.session_date).slice(0, 10) + 'T' + String(s.end_time || s.start_time).slice(0, 5) + ':00+08:00');
    return end.getTime() < Date.now();
}

// The small line under the status: what is happening, or what needs attention.
function statusNote(s) {
    const paid = s.payment?.status === 'paid';
    if (s.status === 'completed') return s.ended_at ? { text: 'Finished ' + clock(s.ended_at) } : null;
    if (s.status === 'cancelled') return null;
    if (s.status === 'confirmed') {
        if (s.started_at && !s.ended_at) return { text: 'In progress since ' + clock(s.started_at) };
        return isPast(s) ? { text: 'Date passed, not marked completed', warn: true } : { text: 'Not started yet' };
    }
    if (isPast(s)) return { text: 'Date passed, never confirmed', warn: true };
    return { text: paid ? 'Waiting for your confirmation' : 'Waiting for payment' };
}

const DOT = "inline-flex items-center gap-1.5 text-sm font-medium capitalize before:h-2 before:w-2 before:rounded-full before:content-[''] ";

function matches(s, query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    const student = ((s.student_profile && s.student_profile.student_name) || '').toLowerCase();
    const tutor = ((s.tutor && s.tutor.name) || '').toLowerCase();
    return student.includes(needle) || tutor.includes(needle);
}

export default function Index({ sessions, studentFilter = null, flashStatus }) {
    const [query, setQuery] = useState('');
    const shown = groupSessions(sessions.filter((s) => matches(s, query)));

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>Sessions</h1>
                    <p className="text-lg text-gray-800">
                        {studentFilter ? 'Every session booked for ' + studentFilter.name + ', past and upcoming' : 'All tutoring sessions, newest first'}
                    </p>
                </div>
            }
        >
            <Head title="Sessions" />

            <div className="space-y-5 px-6 pb-12 pt-6 sm:px-8">
                {flashStatus && FLASH_BANNERS[flashStatus] && (
                    <div role="status" className="rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-3 font-medium text-gray-900">
                        {FLASH_BANNERS[flashStatus]}
                    </div>
                )}

                <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
                        <div className="p-6">
                            {studentFilter && (
                                <div className="mb-4 flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#B3DFDF] py-1 pl-4 pr-1 text-sm text-gray-900">
                                        Student: <strong className="font-semibold">{studentFilter.name}</strong>
                                        <Link
                                            href={route('admin.sessions.index')}
                                            className="ml-1 flex h-7 w-7 items-center justify-center rounded-full text-base hover:bg-white/60"
                                            aria-label="Clear student filter"
                                            title="Show all sessions"
                                        >
                                            ×
                                        </Link>
                                    </span>
                                    <Link href={route('admin.students.index')} className="text-sm font-medium text-[#006B6B] hover:underline">
                                        ← Back to Students
                                    </Link>
                                </div>
                            )}

                            <div className="mb-4 flex flex-wrap items-center gap-3">
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search student or tutor name"
                                    className="w-full max-w-sm rounded-xl border-[1.5px] border-gray-800 px-4 py-2 text-sm focus:border-gray-800 focus:ring-0"
                                />
                                {query && (
                                    <button type="button" onClick={() => setQuery('')} className="rounded-full border border-gray-800 px-4 py-1 text-sm hover:bg-gray-50">Clear</button>
                                )}
                                <span className="text-sm text-gray-600">Showing {shown.length} of {sessions.length} sessions</span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1000px]">
                                    <thead className="border-b border-gray-800 text-left text-sm text-gray-600">
                                        <tr>
                                            <th className="px-4 py-4 font-medium">Student</th>
                                            <th className="px-4 py-4 font-medium">Tutor</th>
                                            <th className="px-4 py-4 font-medium">Subject</th>
                                            <th className="px-4 py-4 font-medium">Date</th>
                                            <th className="px-4 py-4 font-medium">Time</th>
                                            <th className="px-4 py-4 font-medium">Status</th>
                                            <th className="px-4 py-4 font-medium">Payment</th>
                                            <th className="px-4 py-4 font-medium">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {sessions.length === 0 && (
                                            <tr><td className="px-4 py-5 text-gray-700" colSpan="8">{studentFilter ? `${studentFilter.name} has no booked sessions yet.` : 'No sessions booked yet.'}</td></tr>
                                        )}
                                        {sessions.length > 0 && shown.length === 0 && (
                                            <tr><td className="px-4 py-5 text-gray-700" colSpan="8">No sessions match "{query}".</td></tr>
                                        )}
                                        {shown.map((s, i, arr) => (
                                            <tr key={s.id} data-focus={'session-' + s.id} className={firstOfGroup(s, i, arr) ? 'border-t-2 border-gray-800' : ''}>
                                                <td className="px-4 py-5 text-gray-700">
                                                    {firstOfGroup(s, i, arr) ? (<><span className="font-semibold">{s.student_profile ? s.student_profile.student_name : '-'}</span><span className="block text-xs text-gray-600">{arr.filter((x) => studentKey(x) === studentKey(s)).length} session(s)</span></>) : null}
                                                </td>
                                                <td className="px-4 py-5 text-gray-700">{s.tutor ? s.tutor.name : '-'}</td>
                                                <td className="px-4 py-5 text-gray-700">{s.subject}</td>
                                                <td className="whitespace-nowrap px-4 py-5 text-gray-700">{formatDate(s.session_date)}</td>
                                                <td className="whitespace-nowrap px-4 py-5 text-gray-700">{hour(s.start_time)} &ndash; {hour(s.end_time)}</td>
                                                <td className="px-4 py-5">
                                                    <span className={DOT + (STATUS_DOT[s.status] || 'text-gray-700 before:bg-gray-500')}>{STATUS_LABEL[s.status] || s.status}</span>
                                                    {statusNote(s) && (
                                                        <span className={'mt-1 block text-xs ' + (statusNote(s).warn ? 'font-medium text-[#8A5A00]' : 'text-gray-600')}>
                                                            {statusNote(s).warn ? '\u26A0 ' : ''}{statusNote(s).text}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-5"><PaymentLabel payment={s.payment} /></td>
                                                <td className="px-4 py-5"><SessionActions payment={s.payment} session={s} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}

function PaymentLabel({ payment }) {
    if (!payment) return <span className="text-sm text-gray-600">No payment</span>;
    if (payment.status === 'paid') return <span className={DOT + 'text-teal-800 before:bg-teal-600'}>Paid</span>;
    return <span className={DOT + (payment.status === 'failed' ? 'text-red-700 before:bg-red-600' : 'text-gray-700 before:bg-gray-500')}>{PAYMENT_LABEL[payment.status] || payment.status}</span>;
}

const peso = (n) => '\u20B1' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function hour(t) {
    if (!t) return '';
    const [h, m] = String(t).slice(0, 5).split(':').map(Number);
    return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
}

// The facts shown in each "Are you sure?" pop-up for a session.
function sessionDetails(session, payment) {
    return [
        ['Student', session.student_profile?.student_name || '-'],
        ['Subject', session.subject || '-'],
        ['When', formatDate(session.session_date) + ', ' + hour(session.start_time)],
        ...(payment ? [['Amount', peso(payment.amount)]] : []),
    ];
}

// Every action button is the same size, on one line.
const SHAPE = 'inline-flex w-36 items-center justify-center whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 ';
const BTN = SHAPE + 'border-gray-800 text-gray-800 ';

function SessionActions({ payment, session }) {
    const { patch, processing } = useForm();
    const open = ['pending', 'confirmed'].includes(session.status);

    const complete = async () => {
        const yes = await confirmAction({
            title: 'Mark this session as completed?',
            message: 'This can\u2019t be undone. The parent will be asked to review the session.',
            details: sessionDetails(session, null),
            confirmLabel: 'Yes, mark completed',
        });
        if (yes) patch(route('admin.sessions.complete', session.id));
    };

    const markPaid = async () => {
        const yes = await confirmAction({
            title: 'Mark this payment as paid?',
            message: 'Only do this after the money has been received. The parent and tutor will be notified.',
            details: sessionDetails(session, payment),
            confirmLabel: 'Yes, mark as paid',
        });
        if (yes) patch(route('admin.payments.mark-paid', payment.id));
    };

    // A cancelled session that was already paid: the money goes back to the parent.
    if (session.status === 'cancelled' && payment?.status === 'paid') {
        return <RefundAction payment={payment} />;
    }

    if (!open && (!payment || payment.status === 'paid')) {
        return <span className="text-sm text-gray-400">&mdash;</span>;
    }

    return (
        <div className="flex flex-col items-start gap-2">
            {payment && payment.status === 'paid' && session.status === 'pending' && (
                <button type="button" onClick={() => patch(route('admin.sessions.confirm', session.id))} disabled={processing} className={BTN + 'bg-[#DCE7C3]'}>
                    {processing ? 'Updating...' : 'Confirm session'}
                </button>
            )}
            {payment && payment.status === 'paid' && session.status === 'confirmed' && (
                <button type="button" onClick={complete} disabled={processing} className={BTN + 'bg-[#DCE7C3]'}>
                    {processing ? 'Updating...' : 'Mark completed'}
                </button>
            )}
            {payment && payment.status !== 'paid' && (
                <button type="button" onClick={markPaid} disabled={processing} className={BTN + 'bg-[#B8F2E6]'}>
                    {processing ? 'Updating...' : 'Mark as paid'}
                </button>
            )}
            <CancelButton session={session} patch={patch} processing={processing} />
        </div>
    );
}

function RefundAction({ payment }) {
    const [open, setOpen] = useState(false);
    const [reference, setReference] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    if (payment.refunded_at) {
        return (
            <span className="text-sm text-gray-700">
                Refunded{payment.refund_reference ? ' \u00B7 ' + payment.refund_reference : ''}
            </span>
        );
    }

    if (!open) {
        return (
            <div className="flex flex-col items-start gap-1">
                <span className="text-xs font-medium text-[#6B4E00]">Refund due</span>
                <button type="button" onClick={() => setOpen(true)} className={BTN + 'bg-[#FBE7A6]'}>Mark refunded</button>
            </div>
        );
    }

    const save = async (event) => {
        event.preventDefault();
        if (!reference.trim()) {
            setError('Enter the refund reference number first.');
            return;
        }
        const yes = await confirmAction({
            title: 'Record this refund?',
            message: 'This records that the money was sent back to the parent. Check the reference first.',
            details: [['Amount', peso(payment.amount)], ['Reference', reference.trim()]],
            confirmLabel: 'Yes, record refund',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.patch(route('admin.payments.refund', payment.id), { reference }, {
            preserveScroll: true,
            onError: (errors) => setError(errors.reference || errors.payment || 'The refund couldn’t be recorded.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <form onSubmit={save} className="flex flex-col items-start gap-2">
            <label className="text-xs font-medium" htmlFor={'refund-' + payment.id}>GCash or BPI reference</label>
            <input
                id={'refund-' + payment.id}
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                maxLength={100}
                required
                className="w-40 rounded-lg border border-black px-2 py-1 text-sm"
            />
            <div className="flex gap-2">
                <button type="submit" disabled={busy} className={BTN + 'bg-[#FBE7A6]'}>{busy ? 'Saving...' : 'Save refund'}</button>
                <button type="button" onClick={() => setOpen(false)} className={BTN + 'bg-white'}>Cancel</button>
            </div>
            {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
        </form>
    );
}

function CancelButton({ session, patch, processing }) {
    if (!['pending', 'confirmed'].includes(session.status)) return null;

    const cancel = async () => {
        const yes = await confirmAction({
            title: 'Cancel this session?',
            message: 'This can\u2019t be undone. The parent and tutor will be notified. If it was paid, a refund will be due.',
            details: sessionDetails(session, session.payment),
            confirmLabel: 'Yes, cancel session',
            cancelLabel: 'Keep session',
            danger: true,
        });
        if (yes) patch(route('admin.sessions.cancel', session.id));
    };

    return (
        <button
            type="button"
            onClick={cancel}
            disabled={processing}
            className={SHAPE + 'border-red-700 bg-red-50 text-red-800'}
        >
            {processing ? 'Updating...' : 'Cancel session'}
        </button>
    );
}