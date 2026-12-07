import { useEffect, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/Components/ConfirmDialog';
import { Head, Link, router } from '@inertiajs/react';
import { fmtDateTime, fmtTime, fmtTimeRange, formatDate, moneyExact } from '@/utils/format';
import {
    Card, EmptyState, INPUT, InlineError, LABEL, ModalFooter, ModalHeader, PAGE, PageHeader, Pager, PaymentBadge,
    SearchInput, Segmented, SessionBadge, TH, THEAD, inlineError, usePager,
} from '../Partials/AdminUi';

const STATUS_FILTERS = [['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];
const PAGE_SIZE = 25;

function studentKey(s) {
    return String((s.student_profile && s.student_profile.id) || s.student_profile_id || 'none');
}

// Keep each student's sessions together, in the order the students first appear.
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
    if (s.status === 'cancelled') return s.payment?.status === 'paid' && !s.payment.refunded_at ? { text: 'Refund due', warn: true } : null;
    if (s.status === 'confirmed') {
        if (s.started_at && !s.ended_at) return { text: 'In progress since ' + clock(s.started_at) };
        return isPast(s) ? { text: 'Date passed, not marked completed', warn: true } : { text: 'Not started yet' };
    }
    if (isPast(s)) return { text: 'Date passed, never confirmed', warn: true };
    return { text: paid ? 'Waiting for your confirmation' : 'Waiting for payment' };
}

function StatusCell({ session }) {
    const note = statusNote(session);
    return (
        <div>
            <SessionBadge status={session.status} />
            {note && (
                <span className={'mt-1 flex items-center gap-1 text-xs ' + (note.warn ? 'font-semibold text-[#8A5A00]' : 'text-gray-600')}>
                    {note.warn && <Icon name="alert" className="h-3.5 w-3.5" strokeWidth={2} />}{note.text}
                </span>
            )}
        </div>
    );
}

function matches(s, filter, needle) {
    if (filter !== 'all' && s.status !== filter) return false;
    if (!needle) return true;
    const student = (s.student_profile?.student_name || '').toLowerCase();
    const tutor = (s.tutor?.name || '').toLowerCase();
    const subject = (s.subject || '').toLowerCase();
    return student.includes(needle) || tutor.includes(needle) || subject.includes(needle);
}

// The facts shown in each "Are you sure?" pop-up for a session.
function sessionDetails(session, payment) {
    return [
        ['Student', session.student_profile?.student_name || '-'],
        ['Subject', session.subject || '-'],
        ['When', formatDate(session.session_date) + ', ' + fmtTime(session.start_time)],
        ...(payment ? [['Amount', moneyExact(payment.amount)]] : []),
    ];
}

function RefundModal({ payment, onClose }) {
    const [reference, setReference] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const save = async (event) => {
        event.preventDefault();
        if (!reference.trim()) {
            setError('Enter the refund reference number first.');
            return;
        }
        const yes = await confirmAction({
            title: 'Record this refund?',
            message: 'This records that the money was sent back to the parent. Check the reference first.',
            details: [['Amount', moneyExact(payment.amount)], ['Reference', reference.trim()]],
            confirmLabel: 'Yes, record refund',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.patch(route('admin.payments.refund', payment.id), { reference }, {
            preserveScroll: true,
            onSuccess: onClose,
            onError: (errors) => setError(errors.reference || inlineError(errors) || ''),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <form onSubmit={save}>
            <ModalHeader title="Record refund" subtitle={'Send ' + moneyExact(payment.amount) + ' back to the parent first, then record it here.'} onClose={onClose} />
            <div className="space-y-3 px-5 py-5 sm:px-6">
                <label className={LABEL} htmlFor={'refund-' + payment.id}>GCash or BPI reference</label>
                <input
                    id={'refund-' + payment.id}
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    maxLength={100}
                    autoComplete="off"
                    className={INPUT}
                />
                <InlineError message={error} />
            </div>
            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" icon="check" busy={busy} busyLabel="Saving...">Save refund</Button>
            </ModalFooter>
        </form>
    );
}

function SessionActions({ session, onRefund }) {
    const payment = session.payment;
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');
    const open = ['pending', 'confirmed'].includes(session.status);
    const paid = payment?.status === 'paid';

    const run = async (key, url, question) => {
        if (!(await confirmAction(question))) return;
        setBusy(key);
        setError('');
        router.patch(url, {}, {
            preserveScroll: true,
            onError: (e) => setError(inlineError(e) || ''),
            onFinish: () => setBusy(null),
        });
    };

    // A cancelled session that was already paid: the money goes back to the parent.
    if (session.status === 'cancelled' && paid) {
        if (payment.refunded_at) {
            return <span className="text-xs text-gray-700">Refunded {fmtDateTime(payment.refunded_at)}{payment.refund_reference ? ' · ' + payment.refund_reference : ''}</span>;
        }
        return <Button size="sm" variant="soft" icon="refresh" onClick={() => onRefund(payment)}>Record refund</Button>;
    }

    if (!open && (!payment || paid)) {
        return <span className="text-sm text-gray-400" aria-label="No actions">&mdash;</span>;
    }

    const disabled = busy !== null;

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
                {paid && session.status === 'pending' && (
                    <Button size="sm" icon="check" busy={busy === 'confirm'} busyLabel="Confirming..." disabled={disabled}
                        onClick={() => run('confirm', route('admin.sessions.confirm', session.id), {
                            title: 'Confirm this session?',
                            message: 'The parent and tutor will be told the session is confirmed.',
                            details: sessionDetails(session, null),
                            confirmLabel: 'Yes, confirm',
                        })}>
                        Confirm
                    </Button>
                )}
                {paid && session.status === 'confirmed' && (
                    <Button size="sm" icon="checkCircle" busy={busy === 'complete'} busyLabel="Saving..." disabled={disabled}
                        onClick={() => run('complete', route('admin.sessions.complete', session.id), {
                            title: 'Mark this session as completed?',
                            message: 'This can’t be undone. The parent will be asked to review the session.',
                            details: sessionDetails(session, null),
                            confirmLabel: 'Yes, mark completed',
                        })}>
                        Mark completed
                    </Button>
                )}
                {payment && !paid && (
                    <Button size="sm" variant="soft" icon="wallet" busy={busy === 'paid'} busyLabel="Saving..." disabled={disabled}
                        onClick={() => run('paid', route('admin.payments.mark-paid', payment.id), {
                            title: 'Mark this payment as paid?',
                            message: 'Only do this after the money has been received. The parent and tutor will be notified.',
                            details: sessionDetails(session, payment),
                            confirmLabel: 'Yes, mark as paid',
                        })}>
                        Mark paid
                    </Button>
                )}
                {open && (
                    <Button size="sm" variant="dangerOutline" icon="close" busy={busy === 'cancel'} busyLabel="Cancelling..." disabled={disabled}
                        onClick={() => run('cancel', route('admin.sessions.cancel', session.id), {
                            title: 'Cancel this session?',
                            message: 'This can’t be undone. The parent and tutor will be notified. If it was paid, a refund will be due.',
                            details: sessionDetails(session, payment),
                            confirmLabel: 'Yes, cancel session',
                            cancelLabel: 'Keep session',
                            danger: true,
                        })}>
                        Cancel
                    </Button>
                )}
            </div>
            <InlineError message={error} />
        </div>
    );
}

export default function Index({ sessions = [], studentFilter = null }) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [refunding, setRefunding] = useState(null);
    const needle = query.trim().toLowerCase();
    const shown = groupSessions(sessions.filter((s) => matches(s, filter, needle)));
    const pager = usePager(shown, PAGE_SIZE);
    const { setPage } = pager;
    useEffect(() => setPage(0), [filter, needle, setPage]);

    const groupCount = (s) => shown.filter((x) => studentKey(x) === studentKey(s)).length;
    const refundDue = sessions.filter((s) => s.status === 'cancelled' && s.payment?.status === 'paid' && !s.payment.refunded_at).length;

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    title="Sessions"
                    subtitle={studentFilter ? 'Every session booked for ' + studentFilter.name + ', past and upcoming' : 'All tutoring sessions, newest first'}
                />
            }
        >
            <Head title="Sessions" />

            <div className={PAGE}>
                {studentFilter && (
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#B3DFDF] py-1 pl-4 pr-1 text-sm text-gray-900">
                            Student: <strong className="font-semibold">{studentFilter.name}</strong>
                            <Link
                                href={route('admin.sessions.index')}
                                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/60"
                                aria-label="Clear student filter"
                                title="Show all sessions"
                            >
                                <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
                            </Link>
                        </span>
                        <Link href={route('admin.students.index')} className="inline-flex items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline">
                            <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} />Back to Students
                        </Link>
                    </div>
                )}

                {refundDue > 0 && (
                    <p className="flex items-center gap-2 rounded-2xl border border-[#C99A00]/50 bg-[#FBE7A6]/60 px-4 py-2.5 text-sm text-[#5C4400]">
                        <Icon name="alert" className="h-4 w-4 shrink-0" strokeWidth={2} />
                        {refundDue} cancelled {refundDue === 1 ? 'session was' : 'sessions were'} already paid. Record the refund once the money is sent back.
                    </p>
                )}

                <Card bodyClass="">
                    <div className="flex flex-col gap-3 border-b border-black/15 px-4 py-3 sm:px-6 md:flex-row md:items-center">
                        <SearchInput value={query} onChange={setQuery} placeholder="Search student, tutor or subject" className="w-full md:max-w-sm" />
                        <Segmented label="Filter by status" value={filter} onChange={setFilter} options={STATUS_FILTERS} />
                    </div>

                    {shown.length === 0 ? (
                        <EmptyState icon="clipboard" title={sessions.length === 0 ? 'No sessions yet' : 'No sessions match'}>
                            {sessions.length === 0
                                ? (studentFilter ? studentFilter.name + ' has no booked sessions yet.' : 'Booked sessions appear here.')
                                : 'Try another search or status.'}
                        </EmptyState>
                    ) : (
                        <>
                            {/* Phones: one card per session */}
                            <ul className="divide-y divide-black/15 md:hidden">
                                {pager.rows.map((s) => (
                                    <li key={s.id} data-focus={'session-' + s.id} className="space-y-2 px-4 py-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold">{s.student_profile?.student_name || '-'}</p>
                                                <p className="text-sm text-gray-700">{s.subject} &middot; {s.tutor?.name || '-'}</p>
                                                <p className="text-sm text-gray-700">{formatDate(s.session_date)} &middot; {fmtTimeRange(s.start_time, s.end_time)}</p>
                                            </div>
                                            <PaymentBadge status={s.payment?.status} refunded={Boolean(s.payment?.refunded_at)} />
                                        </div>
                                        <StatusCell session={s} />
                                        <SessionActions session={s} onRefund={setRefunding} />
                                    </li>
                                ))}
                            </ul>

                            {/* Tablets and up: table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-sm">
                                    <thead className={THEAD}>
                                        <tr>
                                            <th className={TH + ' pl-6'}>Student</th>
                                            <th className={TH}>Session</th>
                                            <th className={TH}>When</th>
                                            <th className={TH}>Status</th>
                                            <th className={TH}>Payment</th>
                                            <th className={TH + ' pr-6'}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pager.rows.map((s, i, arr) => (
                                            <tr key={s.id} data-focus={'session-' + s.id} className={'align-top ' + (firstOfGroup(s, i, arr) ? 'border-t-[1.5px] border-black/40' : 'border-t border-black/10')}>
                                                <td className="px-4 py-3 pl-6">
                                                    {firstOfGroup(s, i, arr) && (
                                                        <>
                                                            <span className="font-semibold">{s.student_profile?.student_name || '-'}</span>
                                                            <span className="block text-xs text-gray-600">{groupCount(s)} {groupCount(s) === 1 ? 'session' : 'sessions'}</span>
                                                        </>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div>{s.subject}</div>
                                                    <div className="text-xs text-gray-600">{s.tutor?.name || '-'}</div>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div>{formatDate(s.session_date)}</div>
                                                    <div className="text-xs text-gray-600">{fmtTimeRange(s.start_time, s.end_time)}</div>
                                                </td>
                                                <td className="px-4 py-3"><StatusCell session={s} /></td>
                                                <td className="px-4 py-3"><PaymentBadge status={s.payment?.status} refunded={Boolean(s.payment?.refunded_at)} /></td>
                                                <td className="px-4 py-3 pr-6"><SessionActions session={s} onRefund={setRefunding} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pager pager={pager} noun="sessions" />
                        </>
                    )}
                </Card>
            </div>

            <Modal show={refunding !== null} onClose={() => setRefunding(null)} maxWidth="md">
                {refunding && <RefundModal payment={refunding} onClose={() => setRefunding(null)} />}
            </Modal>
        </AuthenticatedLayout>
    );
}
