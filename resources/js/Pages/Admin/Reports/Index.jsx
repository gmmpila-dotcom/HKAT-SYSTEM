import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };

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

const peso = (v) => '₱' + Math.round(Number(v) || 0).toLocaleString('en-PH');
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function Card({ title, subtitle, tint = 'bg-[#EAF1D1]', wide = false, children }) {
    return (
        <section className={'overflow-hidden rounded-3xl border-[1.5px] border-black bg-white ' + (wide ? 'lg:col-span-2' : '')}>
            <div className={'border-b-[1.5px] border-black px-6 py-4 ' + tint}>
                <h3 className="text-2xl" style={FONT_HEAD}>{title}</h3>
                {subtitle && <p className="text-sm text-gray-700">{subtitle}</p>}
            </div>
            <div className="px-6 py-5">{children}</div>
        </section>
    );
}

function Empty({ children }) {
    return <p className="py-6 text-center text-gray-600">{children}</p>;
}

function Kpi({ label, value, note }) {
    return (
        <div className="rounded-3xl border-[1.5px] border-black bg-white px-5 py-4">
            <div className="text-sm text-gray-600">{label}</div>
            <div className="whitespace-nowrap text-3xl font-semibold leading-tight">{value}</div>
            <div className="text-sm text-gray-600">{note}</div>
        </div>
    );
}

function useWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        if (!ref.current) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}

function RevenueChart({ revenue }) {
    const [ref, W] = useWidth();
    const [hidden, setHidden] = useState(() => new Set());
    const [hover, setHover] = useState(null);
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
                    <svg width={W} height={H} role="img" aria-label="Monthly revenue by service type">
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
                                <g key={label + i} onMouseEnter={() => setHover(i)}>
                                    <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill={hover === i ? '#F4F8F8' : 'transparent'} />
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
                {hover !== null && (
                    <div className="pointer-events-none absolute top-0 rounded-xl border-[1.5px] border-black bg-white px-3 py-2 text-sm shadow-sm" style={{ left: Math.min(L + slot * (hover + 0.5) + 12, Math.max(0, W - 200)) }}>
                        <div className="font-semibold">{revenue.labels[hover]}</div>
                        {series.map((s) => (
                            <div key={s.key} className="flex items-center gap-2 whitespace-nowrap">
                                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: SERIES_COLORS[s.key] }} />{s.name}: {peso(s.values[hover])}
                            </div>
                        ))}
                    </div>
                )}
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
                <div className="overflow-x-auto">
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
        <div className="overflow-x-auto">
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

export default function Index({ range = 6, period, revenue, collection, status, tutors = [], subjects = [] }) {
    const totalRevenue = revenue.series.reduce((a, s) => a + s.values.reduce((x, y) => x + y, 0), 0);
    const monthTotal = (i) => revenue.series.reduce((a, s) => a + (s.values[i] || 0), 0);
    const n = revenue.labels.length;
    const change = n > 1 && monthTotal(n - 2) > 0 ? Math.round(((monthTotal(n - 1) - monthTotal(n - 2)) / monthTotal(n - 2)) * 100) : null;

    const setRange = (value) => router.get(route('admin.reports.index'), { range: value }, { preserveScroll: true, preserveState: true, replace: true });

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>Reports</h1>
                    <p className="text-lg text-gray-800">{period.from === period.to ? period.to : period.from + ' to ' + period.to}</p>
                </div>
            }
        >
            <Head title="Reports" />

            <div className="space-y-5 px-6 pb-12 pt-6 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Date range">
                    {RANGES.map(([value, label]) => (
                        <button key={value} type="button" onClick={() => setRange(value)} aria-pressed={range === value}
                            className={'rounded-xl border-[1.5px] border-black px-4 py-2 text-sm font-medium ' + (range === value ? 'bg-[#B3DFDF]' : 'bg-white hover:bg-gray-50')}>
                            {label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2" aria-label="Downloads">
                    <a href={route('admin.exports.sessions')} className="rounded-xl border-[1.5px] border-black bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">Export sessions (CSV)</a>
                    <a href={route('admin.exports.payments')} className="rounded-xl border-[1.5px] border-black bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">Export payments (CSV)</a>
                    <a href={route('admin.backup.database')} className="rounded-xl border-[1.5px] border-[#006B6B] bg-[#006B6B] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Download database backup (.sql)</a>
                </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Kpi label="Revenue collected" value={peso(totalRevenue)} note={change === null ? 'Paid in this period' : (change >= 0 ? '▲ ' : '▼ ') + Math.abs(change) + '% this month vs last'} />
                    <Kpi label="Collection rate" value={collection.billed > 0 ? pct(collection.paid, collection.billed) + '%' : '-'} note={peso(Math.max(0, collection.billed - collection.paid)) + ' unpaid this period'} />
                    <Kpi label="Sessions completed" value={status.completed} note={pct(status.completed, status.booked) + '% of ' + status.booked + ' booked'} />
                    <Kpi label="Cancelled" value={pct(status.cancelled, status.booked) + '%'} note={status.cancelled + ' of ' + status.booked + ' booked'} />
                </div>

                <div className="grid gap-5 lg:grid-cols-2">
                    <Card wide title="Revenue trend by service type" subtitle="Paid amounts per month, split by how the session was held">
                        {totalRevenue > 0 ? <RevenueChart revenue={revenue} /> : <Empty>No payments collected in this period yet.</Empty>}
                    </Card>

                    <Card title="Collection rate" subtitle="Billed vs collected, and who still owes" tint="bg-[#B3DFDF]">
                        <Collection collection={collection} />
                    </Card>

                    <Card title="Session status" subtitle="Where bookings in this period ended up" tint="bg-[#B3DFDF]">
                        <StatusFlow status={status} />
                    </Card>

                    <Card wide title="Tutor workload" subtitle="Click a column to sort. Workload feeds the auto-assign score.">
                        <TutorTable tutors={tutors} />
                    </Card>

                    <Card wide title="Top subjects" subtitle="Completed sessions per subject in this period">
                        <Subjects subjects={subjects} />
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
