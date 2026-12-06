import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Icon from '@/Components/Icon';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Card as BaseCard, PAGE, PageHeader, Segmented, useWidth } from '../Partials/AdminUi';

// HKAT brand colors (see tailwind.config.js).
const C = {
    darkteal: '#006B6B',
    teal: '#2AA9A9',
    aqua: '#B3DFDF',
    sage: '#8FB27A',
    butter: '#FDE08A',
    coral: '#F4906A',
    rose: '#D9707A',
    track: '#E3E9E8',
};
const SERIES_COLORS = { onsite: C.darkteal, home: C.sage, online: C.teal, online_1on1: C.butter };
const RANGES = [[6, 'Last 6 months'], [3, 'Last 3 months'], [1, 'This month']];
const ATTENDED = '#8EDDDD';
const MISSED = '#F4A6A6';

const peso = (v) => '₱' + Math.round(Number(v) || 0).toLocaleString('en-PH');
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function Card({ wide = false, ...props }) {
    return <BaseCard className={wide ? 'lg:col-span-2' : ''} {...props} />;
}

function Empty({ children }) {
    return <p className="py-6 text-center text-gray-600">{children}</p>;
}

function Kpi({ icon, label, value, note }) {
    return (
        <div className="flex items-start gap-3 rounded-3xl border-[1.5px] border-black bg-white px-4 py-4 sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EAF1D1] text-[#006B6B]">
                <Icon name={icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-gray-700">{label}</div>
                <div className="whitespace-nowrap font-display text-2xl font-bold leading-tight sm:text-3xl">{value}</div>
                <div className="text-sm text-gray-600">{note}</div>
            </div>
        </div>
    );
}

function RevenueChart({ revenue }) {
    const [ref, W] = useWidth();
    const [hidden, setHidden] = useState(() => new Set());
    const [hover, setHover] = useState(null);
    const shown = hover ?? revenue.labels.length - 1;
    const H = W < 520 ? 240 : 300;
    const series = revenue.series.filter((s) => !hidden.has(s.key));
    const totals = revenue.labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
    const narrow = W < 520;
    const L = narrow ? 44 : 70;
    const R = 12;
    const T = 22;
    const B = 30;
    const max = Math.max(1000, ...totals) * 1.12;
    const step = [500, 1000, 2500, 5000, 10000, 25000, 50000].find((s) => max / s <= 6) || 100000;
    const y = (v) => T + (H - T - B) * (1 - v / max);
    const slot = W > 0 ? (W - L - R) / revenue.labels.length : 0;
    const bw = Math.min(64, slot * 0.55);

    const toggle = (key) => setHidden((current) => {
        const next = new Set(current);
        if (next.has(key)) next.delete(key);
        else if (next.size < revenue.series.length - 1) next.add(key);
        return next;
    });

    const ticks = [];
    for (let v = 0; v <= max; v += step) ticks.push(v);

    return (
        <div>
            <div ref={ref} className="relative" style={{ height: H }} onMouseLeave={() => setHover(null)}>
                {W > 0 && (
                    <svg width={W} height={H} role="img" aria-label="Monthly revenue by how sessions were held">
                        {ticks.map((v) => (
                            <g key={v}>
                                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={C.track} />
                                <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#5b6664">{narrow ? '₱' + v / 1000 + 'k' : peso(v)}</text>
                            </g>
                        ))}
                        {revenue.labels.map((label, i) => {
                            const cx = L + slot * (i + 0.5);
                            let acc = 0;
                            return (
                                <g key={label + i} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} className="cursor-pointer">
                                    <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill={shown === i ? '#F4F8F8' : 'transparent'} />
                                    {series.map((s) => {
                                        const v = s.values[i];
                                        if (!v) return null;
                                        const top = y(acc + v);
                                        const h = y(acc) - top;
                                        acc += v;
                                        return <rect key={s.key} x={cx - bw / 2} y={top} width={bw} height={h} fill={SERIES_COLORS[s.key]} stroke="#fff" strokeWidth="1.5" />;
                                    })}
                                    {!narrow && totals[i] > 0 && <text x={cx} y={y(totals[i]) - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="#141a19">{peso(totals[i])}</text>}
                                    <text x={cx} y={H - 10} textAnchor="middle" fontSize="13" fill="#141a19">{label}</text>
                                </g>
                            );
                        })}
                    </svg>
                )}
            </div>
            <div className="mt-2 rounded-2xl border border-black/15 bg-[#F7FAF0] px-3 py-2 text-sm">
                <div className="flex items-baseline justify-between gap-2 font-semibold">
                    <span>{revenue.labels[shown]}</span><span>{peso(totals[shown] || 0)}</span>
                </div>
                <div className="mt-1 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
                    {series.map((s) => (
                        <span key={s.key} className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-sm" style={{ background: SERIES_COLORS[s.key] }} />{s.name}</span>
                            <span className="tabular-nums">{peso(s.values[shown])}</span>
                        </span>
                    ))}
                </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4">
                {revenue.series.map((s) => (
                    <button key={s.key} type="button" onClick={() => toggle(s.key)} aria-pressed={!hidden.has(s.key)}
                        className={'inline-flex min-h-[36px] items-center gap-2 text-sm ' + (hidden.has(s.key) ? 'text-gray-400 line-through' : 'text-gray-900')}>
                        <span className="inline-block h-3 w-3 rounded-sm" style={{ background: SERIES_COLORS[s.key] }} />{s.name}
                    </button>
                ))}
            </div>
        </div>
    );
}

function Bar({ value, max, color, height = 'h-7' }) {
    return (
        <div className={'overflow-hidden rounded-lg ' + height} style={{ background: C.track }}>
            <div className={'h-full rounded-lg transition-[width] duration-500 motion-reduce:transition-none'} style={{ width: (max > 0 ? (value / max) * 100 : 0) + '%', background: color }} />
        </div>
    );
}

function Collection({ collection }) {
    const unpaid = Math.max(0, collection.billed - collection.paid);
    const rate = pct(collection.paid, collection.billed);
    const ageChip = (days) => (days > 14 ? 'bg-[#F2B3B3] text-[#7a1f1f]' : days > 7 ? 'bg-[#FBE7A6] text-[#6b4e00]' : 'bg-[#BFEBC4] text-[#1d4a22]');

    return (
        <>
            {collection.billed > 0 ? (
                <>
                    <div className="flex flex-wrap items-baseline gap-3">
                        <span className="text-5xl font-semibold leading-none">{rate}%</span>
                        <span className="text-gray-600">{peso(collection.paid)} collected of {peso(collection.billed)} billed</span>
                    </div>
                    <div className="mt-4 flex h-4 overflow-hidden rounded-full" style={{ background: C.track }} aria-hidden="true">
                        <span style={{ width: rate + '%', background: C.darkteal }} />
                        <span style={{ width: 100 - rate + '%', background: C.coral }} />
                    </div>
                    <div className="mt-2 flex gap-4 text-sm">
                        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: C.darkteal }} />Collected</span>
                        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: C.coral }} />Unpaid {peso(unpaid)}</span>
                    </div>
                </>
            ) : (
                <p className="text-gray-600">No billed sessions in this period yet.</p>
            )}

            <h4 className="mb-1 mt-6 font-semibold">Still owes (any date)</h4>
            {collection.owing.length === 0 ? (
                <Empty>Everyone is paid up.</Empty>
            ) : (
                <>
                <ul className="space-y-3 md:hidden">
                    {collection.owing.map((o) => (
                        <li key={o.student_id} className="rounded-2xl border-[1.5px] border-black/15 bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="truncate font-semibold">{o.parent || '-'}</div>
                                    <div className="truncate text-sm text-gray-600">{o.student}</div>
                                </div>
                                <div className="shrink-0 text-right">
                                    <div className="font-semibold tabular-nums">{peso(o.amount)}</div>
                                    <div className="text-xs text-gray-600">{o.count} unpaid</div>
                                </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-3">
                                <span className={'whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs ' + ageChip(o.days)}>Oldest {o.days} {o.days === 1 ? 'day' : 'days'}</span>
                                <Link href={route('admin.sessions.index', { student: o.student_id })} className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-xl border-[1.5px] border-[#006B6B] px-3 text-sm font-semibold text-[#006B6B] hover:bg-[#006B6B] hover:text-white">
                                    View sessions
                                </Link>
                            </div>
                        </li>
                    ))}
                </ul>
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[440px] text-left">
                        <thead className="border-b-[1.5px] border-black text-xs text-gray-600">
                            <tr><th className="py-2 pr-2 font-medium">Parent · student</th><th className="px-2 py-2 text-right font-medium">Unpaid</th><th className="px-2 py-2 text-right font-medium">Amount</th><th className="px-2 py-2 font-medium">Oldest</th><th /></tr>
                        </thead>
                        <tbody>
                            {collection.owing.map((o) => (
                                <tr key={o.student_id} className="border-b border-gray-200 last:border-b-0">
                                    <td className="py-3 pr-2"><div>{o.parent || '-'}</div><div className="text-sm text-gray-600">{o.student}</div></td>
                                    <td className="px-2 py-3 text-right tabular-nums">{o.count}</td>
                                    <td className="whitespace-nowrap px-2 py-3 text-right font-semibold tabular-nums">{peso(o.amount)}</td>
                                    <td className="px-2 py-3"><span className={'whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs ' + ageChip(o.days)}>{o.days} {o.days === 1 ? 'day' : 'days'}</span></td>
                                    <td className="py-3 pl-2 text-right">
                                        <Link href={route('admin.sessions.index', { student: o.student_id })} className="whitespace-nowrap rounded-xl border-[1.5px] border-[#006B6B] px-3 py-1.5 text-sm font-semibold text-[#006B6B] hover:bg-[#006B6B] hover:text-white">
                                            View sessions
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                </>
            )}
        </>
    );
}

function StatusFlow({ status }) {
    if (status.booked === 0) return <Empty>No sessions booked in this period.</Empty>;
    const rows = [
        ['Booked', status.booked, C.aqua],
        ['Got confirmed', status.confirmed, C.teal],
        ['Completed', status.completed, C.darkteal],
        ['Cancelled', status.cancelled, C.rose],
        ['Still pending', status.pending, C.butter],
    ];
    return (
        <>
            <div className="space-y-3">
                {rows.map(([label, value, color]) => (
                    <div key={label} className="grid grid-cols-[100px_minmax(0,1fr)_84px] items-center gap-3 sm:grid-cols-[120px_minmax(0,1fr)_96px]">
                        <span>{label}</span>
                        <Bar value={value} max={status.booked} color={color} />
                        <span className="whitespace-nowrap text-right tabular-nums"><b>{value}</b> · {pct(value, status.booked)}%</span>
                    </div>
                ))}
            </div>
            <p className="mt-4 text-sm text-gray-600">
                {status.completed} of {status.booked} booked sessions were held ({pct(status.completed, status.booked)}%). "Got confirmed" counts sessions that reached confirmed, including ones now completed.
            </p>
        </>
    );
}

const TUTOR_COLUMNS = [['name', 'Tutor'], ['sessions', 'Completed'], ['hours', 'Hours'], ['upcoming', 'Upcoming'], ['revenue', 'Revenue'], ['rating', 'Rating'], ['owed', 'Payout owed']];

function TutorTable({ tutors }) {
    const [sort, setSort] = useState({ key: 'hours', dir: -1 });
    if (tutors.length === 0) return <Empty>No tutors yet.</Empty>;

    const rows = [...tutors].sort((a, b) => (sort.key === 'name'
        ? a.name.localeCompare(b.name) * sort.dir
        : ((a[sort.key] ?? -1) - (b[sort.key] ?? -1)) * sort.dir));
    const maxLoad = Math.max(1, ...tutors.map((t) => t.hours));
    const pick = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : key === 'name' ? 1 : -1 }));

    return (
        <div>
            <div className="mb-3 flex items-center gap-2 md:hidden">
                <label htmlFor="tutor-sort" className="text-sm text-gray-600">Sort by</label>
                <select
                    id="tutor-sort"
                    value={sort.key}
                    onChange={(e) => pick(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-xl border-[1.5px] border-black/20 bg-white py-1.5 text-sm focus:border-[#006B6B] focus:ring-[#006B6B]"
                >
                    {TUTOR_COLUMNS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
            </div>
            <ul className="space-y-3 md:hidden">
                {rows.map((t) => (
                    <li key={t.id} className="rounded-2xl border-[1.5px] border-black/15 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 truncate font-semibold">{t.name}</div>
                            <div className="shrink-0 text-sm tabular-nums">{t.rating !== null ? t.rating.toFixed(1) + ' ★' : <span className="text-gray-500">No reviews</span>}</div>
                        </div>
                        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                            {[['Completed', t.sessions], ['Hours', t.hours], ['Upcoming', t.upcoming]].map(([label, value]) => (
                                <div key={label} className="rounded-xl bg-[#EAF1D1]/70 px-2 py-2">
                                    <dt className="text-[11px] text-gray-600">{label}</dt>
                                    <dd className="font-semibold tabular-nums">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
                            <span className="text-gray-600">Revenue <b className="text-gray-900 tabular-nums">{peso(t.revenue)}</b></span>
                            <span className="text-gray-600">Owed <b className="text-gray-900 tabular-nums">{t.owner ? 'Owner' : peso(t.owed)}</b></span>
                        </div>
                        <div className="mt-3"><Bar value={t.hours} max={maxLoad} color={t.hours / maxLoad > 0.85 && t.hours > 0 ? C.coral : C.teal} height="h-2" /></div>
                    </li>
                ))}
            </ul>
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left">
                <thead className="border-b-[1.5px] border-black text-xs text-gray-600">
                    <tr>
                        {TUTOR_COLUMNS.map(([key, label], i) => (
                            <th key={key} aria-sort={sort.key === key ? (sort.dir < 0 ? 'descending' : 'ascending') : 'none'} className={'py-2 font-medium ' + (i === 0 ? 'pr-2' : 'px-2 text-right')}>
                                <button type="button" onClick={() => pick(key)} className="hover:text-gray-900">
                                    {label}{sort.key === key ? (sort.dir < 0 ? ' ▼' : ' ▲') : ''}
                                </button>
                            </th>
                        ))}
                        <th className="px-2 py-2 font-medium">Load</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((t) => (
                        <tr key={t.id} className="border-b border-gray-200 last:border-b-0">
                            <td className="py-3 pr-2">{t.name}</td>
                            <td className="px-2 py-3 text-right tabular-nums">{t.sessions}</td>
                            <td className="px-2 py-3 text-right tabular-nums">{t.hours}</td>
                            <td className="px-2 py-3 text-right tabular-nums">{t.upcoming}</td>
                            <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums">{peso(t.revenue)}</td>
                            <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums">{t.rating !== null ? t.rating.toFixed(1) + ' ★' : <span className="text-gray-500">No reviews</span>}</td>
                            <td className="whitespace-nowrap px-2 py-3 text-right font-semibold tabular-nums">{t.owner ? <span className="font-normal text-gray-600">Owner</span> : peso(t.owed)}</td>
                            <td className="w-40 px-2 py-3"><Bar value={t.hours} max={maxLoad} color={t.hours / maxLoad > 0.85 && t.hours > 0 ? C.coral : C.teal} height="h-3" /></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            </div>
            <p className="mt-3 text-sm text-gray-600">Completed, hours and revenue are for this period. Payout owed is everything not paid out yet, same as the Payroll page.</p>
        </div>
    );
}

function Subjects({ subjects }) {
    if (subjects.length === 0) return <Empty>No completed sessions in this period yet.</Empty>;
    const max = subjects[0].count;
    return (
        <div className="space-y-2">
            {subjects.map((s, i) => (
                <div key={s.name} className="grid grid-cols-[96px_minmax(0,1fr)_40px] items-center gap-3">
                    <span className="truncate">{s.name}</span>
                    <Bar value={s.count} max={max} color={i === 0 ? C.darkteal : C.sage} />
                    <span className="text-right font-semibold tabular-nums">{s.count}</span>
                </div>
            ))}
        </div>
    );
}

// Held vs cancelled sessions per week. Drawn at real width, values listed below so phones can read them.
function AttendanceChart({ attendance }) {
    const [ref, W] = useWidth();
    const weeks = attendance.weeks || [];
    const [active, setActive] = useState(null);
    const shown = active ?? weeks.length - 1;
    const H = W < 480 ? 200 : 240;
    const L = 32;
    const R = 8;
    const T = 12;
    const B = 28;
    const innerH = H - T - B;
    const max = Math.max(4, ...weeks.map((w) => w.attended + w.missed));
    const step = Math.max(1, Math.ceil(max / 4));
    const top = step * 4;
    const slot = W > 0 ? (W - L - R) / Math.max(weeks.length, 1) : 0;
    const bw = Math.min(56, slot * 0.55);
    const y = (v) => T + innerH - (v / top) * innerH;
    const current = weeks[shown];

    if (attendance.rate === null || attendance.rate === undefined) {
        return <Empty>No completed or cancelled sessions in the last 5 weeks yet.</Empty>;
    }

    return (
        <div>
            <div ref={ref} style={{ height: H }} onMouseLeave={() => setActive(null)}>
                {W > 0 && (
                    <svg width={W} height={H} role="img" aria-label="Sessions attended and missed per week">
                        {[0, 1, 2, 3, 4].map((i) => (
                            <g key={i}>
                                <line x1={L} x2={W - R} y1={y(i * step)} y2={y(i * step)} stroke={C.track} />
                                <text x={L - 6} y={y(i * step) + 4} textAnchor="end" fontSize="11" fill="#5b6664">{i * step}</text>
                            </g>
                        ))}
                        {weeks.map((w, i) => {
                            const cx = L + slot * (i + 0.5);
                            return (
                                <g key={w.label} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} className="cursor-pointer">
                                    <rect x={cx - slot / 2} y={T} width={slot} height={innerH} fill={shown === i ? '#F4F8F8' : 'transparent'} />
                                    <rect x={cx - bw / 2} y={y(w.attended)} width={bw} height={y(0) - y(w.attended)} fill={ATTENDED} stroke="#222" strokeWidth="0.8" />
                                    <rect x={cx - bw / 2} y={y(w.attended + w.missed)} width={bw} height={y(w.attended) - y(w.attended + w.missed)} fill={MISSED} stroke="#222" strokeWidth="0.8" />
                                    <text x={cx} y={H - 9} textAnchor="middle" fontSize="12" fill="#141a19" fontWeight={shown === i ? 700 : 400}>{w.label}</text>
                                </g>
                            );
                        })}
                    </svg>
                )}
            </div>
            {current && (
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 rounded-2xl border border-black/15 bg-[#F7FAF0] px-3 py-2 text-sm">
                    <span className="font-semibold">Week of {current.label}</span>
                    <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-black/40" style={{ background: ATTENDED }} />Attended {current.attended}</span>
                    <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-black/40" style={{ background: MISSED }} />Missed {current.missed}</span>
                </p>
            )}
            <p className="mt-3 text-sm text-gray-700">
                Attendance is <strong>{attendance.rate}%</strong> over 5 weeks. Missed means cancelled sessions.
                {attendance.topMissed && attendance.topMissed.count > 0 ? ' Most cancelled: ' + attendance.topMissed.name + ' (' + attendance.topMissed.count + ').' : ''}
            </p>
        </div>
    );
}

export default function Index({ range = 6, period, revenue, collection, status, attendance = { weeks: [], rate: null }, tutors = [], subjects = [] }) {
    const totalRevenue = revenue.series.reduce((a, s) => a + s.values.reduce((x, y) => x + y, 0), 0);
    const monthTotal = (i) => revenue.series.reduce((a, s) => a + (s.values[i] || 0), 0);
    const n = revenue.labels.length;
    const change = n > 1 && monthTotal(n - 2) > 0 ? Math.round(((monthTotal(n - 1) - monthTotal(n - 2)) / monthTotal(n - 2)) * 100) : null;
    const periodText = period.from === period.to ? period.to : period.from + ' to ' + period.to;

    const setRange = (value) => router.get(route('admin.reports.index'), { range: Number(value) }, { preserveScroll: true, preserveState: true, replace: true });

    return (
        <AuthenticatedLayout header={<PageHeader title="Reports" subtitle={periodText} />}>
            <Head title="Reports" />

            <div className={PAGE}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <Segmented label="Date range" value={String(range)} onChange={setRange} options={RANGES.map(([value, label]) => [String(value), label])} />

                    <div className="flex flex-wrap gap-2" aria-label="Downloads">
                        {/* plain links: these are file downloads, not Inertia pages */}
                        <a href={route('admin.exports.sessions', { range })} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[1.5px] border-black bg-white px-3.5 text-sm font-semibold hover:bg-gray-50">
                            <Icon name="download" className="h-4 w-4" strokeWidth={2} />Sessions CSV
                        </a>
                        <a href={route('admin.exports.payments', { range })} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[1.5px] border-black bg-white px-3.5 text-sm font-semibold hover:bg-gray-50">
                            <Icon name="download" className="h-4 w-4" strokeWidth={2} />Payments CSV
                        </a>
                        <a href={route('admin.backup.database')} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[1.5px] border-transparent bg-[#006B6B] px-3.5 text-sm font-semibold text-white hover:bg-[#005555]">
                            <Icon name="database" className="h-4 w-4" strokeWidth={2} />Full backup (.sql)
                        </a>
                    </div>
                </div>
                <p className="-mt-2 text-xs text-gray-600">CSV exports cover sessions dated {periodText}. The backup always has everything.</p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                    <Kpi icon="wallet" label="Revenue collected" value={peso(totalRevenue)} note={change === null ? 'Paid in this period' : (change >= 0 ? '▲ ' : '▼ ') + Math.abs(change) + '% this month vs last'} />
                    <Kpi icon="receipt" label="Collection rate" value={collection.billed > 0 ? pct(collection.paid, collection.billed) + '%' : '-'} note={peso(Math.max(0, collection.billed - collection.paid)) + ' unpaid this period'} />
                    <Kpi icon="checkCircle" label="Sessions completed" value={status.completed} note={pct(status.completed, status.booked) + '% of ' + status.booked + ' booked'} />
                    <Kpi icon="close" label="Cancelled" value={pct(status.cancelled, status.booked) + '%'} note={status.cancelled + ' of ' + status.booked + ' booked'} />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <Card wide title="Revenue by how sessions were held" subtitle="Paid amounts per month (refunds left out): on-site, home, online class, online 1-on-1. Tap a bar for its numbers.">
                        {totalRevenue > 0 ? <RevenueChart revenue={revenue} /> : <Empty>No payments collected in this period yet.</Empty>}
                    </Card>

                    <Card title="Collection rate" subtitle="Billed vs collected, and who still owes" tint="bg-[#B3DFDF]">
                        <Collection collection={collection} />
                    </Card>

                    <Card title="Session status" subtitle="Where bookings in this period ended up" tint="bg-[#B3DFDF]">
                        <StatusFlow status={status} />
                    </Card>

                    <Card title="Attendance" subtitle="Sessions held vs cancelled, last 5 weeks">
                        <AttendanceChart attendance={attendance} />
                    </Card>

                    <Card title="Top subjects" subtitle="Completed sessions per subject in this period">
                        <Subjects subjects={subjects} />
                    </Card>

                    <Card wide title="Tutor workload" subtitle="Tap a column to sort. Workload feeds the auto-assign score.">
                        <TutorTable tutors={tutors} />
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
