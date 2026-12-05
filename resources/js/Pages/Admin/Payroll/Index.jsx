import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { confirmAction } from '@/Components/ConfirmDialog';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const peso = (n) => '\u20B1' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function TutorBlock({ tutor }) {
    const [reference, setReference] = useState('');
    const [busy, setBusy] = useState(false);

    const pay = async () => {
        if (!reference.trim()) { window.alert('Enter the GCash reference number first.'); return; }
        const yes = await confirmAction({
            title: 'Record this payout?',
            message: 'This marks the tutor\u2019s sessions as paid out. Check the GCash reference first.',
            details: [['Tutor', tutor.name], ['Amount', peso(tutor.total_owed)], ['GCash reference', reference.trim()]],
            confirmLabel: 'Yes, record payout',
        });
        if (!yes) return;
        setBusy(true);
        router.post(route('admin.payroll.pay', tutor.tutor_id), { reference }, { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black bg-[#EAF1D1] px-6 py-4">
                <div>
                    <h3 className="text-2xl" style={FONT_HEAD}>{tutor.name}{tutor.owner ? ' (owner, 100%)' : ''}</h3>
                    <p className="text-gray-700">GCash: {tutor.gcash || 'not set'}</p>
                </div>
                <div className="text-right">
                    <div className="text-sm text-gray-700">Total owed to tutor</div>
                    <div className="text-3xl font-bold" style={FONT_HEAD}>{peso(tutor.total_owed)}</div>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-black/40 text-gray-700">
                        <tr><th className="px-4 py-2">Date</th><th className="px-4 py-2">Student</th><th className="px-4 py-2">Subject</th><th className="px-4 py-2">Price</th><th className="px-4 py-2">Tutor share</th><th className="px-4 py-2">Admin share</th><th className="px-4 py-2">Tip</th></tr>
                    </thead>
                    <tbody>
                        {tutor.sessions.map((s) => (
                            <tr key={s.id} className="border-b border-black/10">
                                <td className="px-4 py-2">{s.date}</td><td className="px-4 py-2">{s.student}</td><td className="px-4 py-2">{s.subject}</td>
                                <td className="px-4 py-2">{peso(s.price)}</td><td className="px-4 py-2">{peso(s.tutor_share)}</td><td className="px-4 py-2">{peso(s.admin_share)}</td><td className="px-4 py-2">{peso(s.tip)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-wrap items-center gap-3 px-6 py-4 print:hidden">
                <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="GCash reference no." className="rounded-xl border-[1.5px] border-black px-4 py-2" />
                <button type="button" disabled={busy} onClick={pay} className="rounded-xl border-[1.5px] border-black bg-[#B3DFDF] px-5 py-2 hover:opacity-80 disabled:opacity-50">Mark as paid</button>
                <span className="text-sm text-gray-700">Send the money in the GCash app first, then record it here.</span>
            </div>
        </section>
    );
}

export default function Index({ tutors = [], history = [] }) {
    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold" style={FONT_HEAD}>Payroll</h1>
                        <p className="text-lg text-gray-800">Completed, paid sessions. Tutors get 40% (owner 100%) plus 100% of tips.</p>
                    </div>
                    <button type="button" onClick={() => window.print()} className="rounded-xl border-[1.5px] border-black bg-white px-5 py-2 print:hidden">Print</button>
                </div>
            }
        >
            <Head title="Payroll" />
            <div className="space-y-6 px-6 pb-12 pt-6 sm:px-8">
                {tutors.length === 0 && <p className="text-gray-800">Nothing to pay right now.</p>}
                {tutors.map((t) => <TutorBlock key={t.tutor_id} tutor={t} />)}
                {history.length > 0 && (
                    <section className="rounded-3xl border-[1.5px] border-black bg-white p-6">
                        <h3 className="mb-3 text-2xl" style={FONT_HEAD}>Recent payouts</h3>
                        {history.map((h, i) => (
                            <div key={i} className="flex justify-between border-b border-black/10 py-1 text-sm">
                                <span>{h.name} &middot; ref {h.reference}</span><span>{peso(h.tutor_amount)}</span>
                            </div>
                        ))}
                    </section>
                )}
            </div>
        </AuthenticatedLayout>
    );
}