import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';
import { fmtDateTime, formatDate, moneyExact } from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Card, EmptyState, INPUT, InlineError, PAGE, PageHeader, TH, THEAD, inlineError } from '../Partials/AdminUi';

function TutorBlock({ tutor }) {
    const [reference, setReference] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const pay = async (event) => {
        event.preventDefault();
        if (!reference.trim()) {
            setError('Enter the GCash reference number first.');
            return;
        }
        const yes = await confirmAction({
            title: 'Record this payout?',
            message: 'This marks the tutor’s sessions as paid out. Check the GCash reference first.',
            details: [['Tutor', tutor.name], ['Amount', moneyExact(tutor.total_owed)], ['GCash reference', reference.trim()]],
            confirmLabel: 'Yes, record payout',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.post(route('admin.payroll.pay', tutor.tutor_id), { reference: reference.trim() }, {
            preserveScroll: true,
            onError: (e) => setError(inlineError(e) || ''),
            onFinish: () => setBusy(false),
        });
    };

    const count = tutor.sessions.length;

    return (
        <Card
            title={tutor.name}
            subtitle={count + ' ' + (count === 1 ? 'session' : 'sessions') + ' · GCash ' + (tutor.gcash || 'not set')}
            bodyClass=""
            action={
                <div className="text-right">
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-700">Owed to tutor</div>
                    <div className="font-display text-2xl font-bold">{moneyExact(tutor.total_owed)}</div>
                    <div className="text-xs text-gray-700">Studio keeps {moneyExact(tutor.admin_total)}</div>
                </div>
            }
        >
            {/* Phones: one line per session */}
            <ul className="divide-y divide-black/10 md:hidden">
                {tutor.sessions.map((s) => (
                    <li key={s.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                        <div className="min-w-0">
                            <p className="font-semibold">{s.student || '-'}</p>
                            <p className="text-gray-600">{formatDate(s.date)} &middot; {s.subject}</p>
                            <p className="text-xs text-gray-600">Price {moneyExact(s.price)}{s.tip > 0 ? ' · tip ' + moneyExact(s.tip) : ''}</p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums">{moneyExact(s.owed)}</span>
                    </li>
                ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                    <thead className={THEAD}>
                        <tr>
                            <th className={TH + ' pl-6'}>Date</th>
                            <th className={TH}>Student</th>
                            <th className={TH}>Subject</th>
                            <th className={TH + ' text-right'}>Price</th>
                            <th className={TH + ' text-right'}>Tutor share</th>
                            <th className={TH + ' text-right'}>Studio share</th>
                            <th className={TH + ' text-right'}>Tip</th>
                            <th className={TH + ' pr-6 text-right'}>Owed</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10">
                        {tutor.sessions.map((s) => (
                            <tr key={s.id}>
                                <td className="whitespace-nowrap px-4 py-2.5 pl-6">{formatDate(s.date)}</td>
                                <td className="px-4 py-2.5">{s.student}</td>
                                <td className="px-4 py-2.5">{s.subject}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{moneyExact(s.price)}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{moneyExact(s.tutor_share)}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{moneyExact(s.admin_share)}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{moneyExact(s.tip)}</td>
                                <td className="px-4 py-2.5 pr-6 text-right font-semibold tabular-nums">{moneyExact(s.owed)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <form onSubmit={pay} className="space-y-2 border-t border-black/15 bg-[#FBFCF7] px-4 py-4 sm:px-6 print:hidden">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="sr-only" htmlFor={'ref-' + tutor.tutor_id}>GCash reference number</label>
                    <input
                        id={'ref-' + tutor.tutor_id}
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        maxLength={100}
                        autoComplete="off"
                        placeholder="GCash reference no."
                        className={INPUT + ' sm:max-w-xs'}
                    />
                    <Button type="submit" variant="soft" icon="check" busy={busy} busyLabel="Recording...">Record payout</Button>
                </div>
                <p className="text-xs text-gray-600">Send the money in the GCash app first, then record it here.</p>
                <InlineError message={error} />
            </form>
        </Card>
    );
}

export default function Index({ tutors = [], history = [] }) {
    const owed = tutors.reduce((sum, t) => sum + Number(t.total_owed || 0), 0);

    return (
        <AuthenticatedLayout
            header={
                <PageHeader title="Payroll" subtitle="Completed, paid sessions not paid out yet. Tutors get their share plus 100% of tips; the owner keeps all of theirs and isn't listed.">
                    <Button variant="secondary" size="sm" icon="download" onClick={() => window.print()}>Print</Button>
                </PageHeader>
            }
        >
            <Head title="Payroll" />
            <div className={PAGE}>
                {tutors.length === 0 ? (
                    <Card>
                        <EmptyState icon="wallet" title="Nothing to pay right now">Completed, paid sessions show up here until you record the payout.</EmptyState>
                    </Card>
                ) : (
                    <p className="flex items-center gap-2 text-sm text-gray-700">
                        <Icon name="wallet" className="h-4 w-4" />
                        {moneyExact(owed)} owed to {tutors.length} {tutors.length === 1 ? 'tutor' : 'tutors'}
                    </p>
                )}

                {tutors.map((t) => <TutorBlock key={t.tutor_id} tutor={t} />)}

                {history.length > 0 && (
                    <Card title="Recent payouts" subtitle="One row per recorded payout" bodyClass="">
                        <ul className="divide-y divide-black/10">
                            {history.map((h) => (
                                <li key={h.tutor_id + '-' + h.reference + '-' + h.paid_at} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm sm:px-6">
                                    <div className="min-w-0">
                                        <p className="font-semibold">{h.name}</p>
                                        <p className="text-gray-600">
                                            {fmtDateTime(h.paid_at)} &middot; ref {h.reference} &middot; {h.sessions} {h.sessions === 1 ? 'session' : 'sessions'}
                                        </p>
                                    </div>
                                    <span className="font-semibold tabular-nums">{moneyExact(h.total)}</span>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
