import { router } from '@inertiajs/react';
import { useState } from 'react';

const DAYS = [['sun', 'Sun'], ['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat']];
const HOURS = Array.from({ length: 15 }, (_, i) => String(i + 6).padStart(2, '0') + ':00');

function label(slot) {
    const h = Number(slot.slice(0, 2));
    return (h % 12 === 0 ? 12 : h % 12) + (h >= 12 ? ' PM' : ' AM');
}

export default function AvailabilityModal({ tutor, onClose }) {
    const start = {};
    DAYS.forEach(([key]) => { start[key] = [...((tutor.availability && tutor.availability[key]) || [])]; });
    const [week, setWeek] = useState(start);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const toggle = (day, slot) => {
        const has = week[day].includes(slot);
        setWeek({ ...week, [day]: has ? week[day].filter((s) => s !== slot) : [...week[day], slot] });
    };

    const save = () => {
        setBusy(true);
        router.put(route('admin.tutors.availability.update', tutor.id), { availability: week }, {
            preserveScroll: true,
            onSuccess: onClose,
            onError: (e) => setError(Object.values(e)[0] || 'Could not save.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-3xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-2xl font-bold" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Availability for {tutor.name}</h3>
                <p className="text-gray-700">Tap an hour to turn it on or off. Green means available.</p>
                <div className="mt-4 overflow-x-auto">
                    <table className="text-sm">
                        <thead><tr><th className="p-1"></th>{HOURS.map((h) => <th key={h} className="min-w-[2.75rem] whitespace-nowrap p-1 text-xs font-normal">{label(h)}</th>)}</tr></thead>
                        <tbody>
                            {DAYS.map(([key, name]) => (
                                <tr key={key}>
                                    <td className="p-1 pr-2">{name}</td>
                                    {HOURS.map((h) => (
                                        <td key={h} className="p-0.5">
                                            <button type="button" onClick={() => toggle(key, h)} className={'h-8 w-11 rounded-lg border border-black/50 ' + (week[key].includes(h) ? 'bg-[#B8F2C0]' : 'bg-white')} aria-label={name + ' ' + label(h)} />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {error && <p className="mt-2 text-red-700">{error}</p>}
                <div className="mt-5 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="rounded-xl border-[1.5px] border-black bg-white px-5 py-2">Cancel</button>
                    <button type="button" disabled={busy} onClick={save} className="rounded-xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-2 disabled:opacity-50">{busy ? 'Saving...' : 'Save availability'}</button>
                </div>
            </div>
        </div>
    );
}