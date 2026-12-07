import { fmtTime } from '@/utils/format';

// A tutor's weekly hours as one bar per day (filled = free to teach), with the
// times written out under each bar. `week` looks like { mon: ['09:00','10:00'], ... }.
const DAYS = [
    ['sun', 'Sun'], ['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'],
];

const hourOf = (time) => Number(String(time).slice(0, 2));
const label = (h) => fmtTime(String(h).padStart(2, '0') + ':00');
const shortLabel = (h) => (h % 12 === 0 ? 12 : h % 12) + (h < 12 || h === 24 ? ' AM' : ' PM');

/** [9,10,13] -> [[9,11],[13,14]] */
function toRanges(hours) {
    const ranges = [];
    hours.forEach((h) => {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h) last[1] = h + 1;
        else ranges.push([h, h + 1]);
    });
    return ranges;
}

export function weekHourCount(week = {}) {
    return DAYS.reduce((sum, [key]) => sum + (week[key] || []).length, 0);
}

export default function WeekAvailability({ week = {}, emptyText = 'No hours saved yet.' }) {
    const byDay = DAYS.map(([key, name]) => {
        const hours = [...new Set((week[key] || []).map(hourOf))].sort((a, b) => a - b);
        return { key, name, hours, ranges: toRanges(hours) };
    });
    const all = byDay.flatMap((d) => d.hours);

    if (all.length === 0) {
        return <p className="rounded-2xl border border-dashed border-black/20 px-4 py-5 text-center text-sm text-gray-600">{emptyText}</p>;
    }

    // Show the studio day from the earliest to the latest hour anyone is free (at least 8 AM–6 PM).
    const start = Math.min(8, ...all);
    const end = Math.max(18, ...all.map((h) => h + 1));
    const slots = Array.from({ length: end - start }, (_, i) => start + i);
    const mid = start + Math.round((end - start) / 2);

    return (
        <div className="rounded-2xl border border-black/15 bg-white">
            {/* Hour scale */}
            <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-3 border-b border-black/10 px-4 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                <span />
                <span className="flex justify-between">
                    <span>{shortLabel(start)}</span>
                    <span>{shortLabel(mid)}</span>
                    <span>{shortLabel(end)}</span>
                </span>
            </div>

            <ul className="divide-y divide-black/5">
                {byDay.map((day) => {
                    const free = new Set(day.hours);
                    return (
                        <li key={day.key} className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-3 px-4 py-2.5">
                            <span className={'pt-0.5 text-sm font-bold ' + (day.hours.length ? 'text-[#1c1c1c]' : 'text-gray-400')}>{day.name}</span>
                            <div className="min-w-0">
                                <div className="flex gap-[2px]" aria-hidden="true">
                                    {slots.map((h) => (
                                        <span
                                            key={h}
                                            className={'h-2.5 flex-1 first:rounded-l-full last:rounded-r-full ' + (free.has(h) ? 'bg-[#006B6B]' : 'bg-[#EAF1D1]')}
                                        />
                                    ))}
                                </div>
                                <p className={'mt-1 text-xs leading-relaxed ' + (day.hours.length ? 'text-gray-700' : 'text-gray-400')}>
                                    {day.ranges.length
                                        ? day.ranges.map(([a, b]) => `${label(a)} – ${label(b)}`).join(' · ')
                                        : 'Not available'}
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
