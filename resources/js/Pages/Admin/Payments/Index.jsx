import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/Components/ConfirmDialog';
import { fmtDateTime, fmtTimeRange, formatDate, money, moneyExact } from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Card, DetailList, EmptyState, INPUT, InlineError, ModalFooter, ModalHeader, PAGE, PageHeader, Pager, PaymentBadge,
    SearchInput, Segmented, TH, THEAD, inlineError, usePager, useWidth,
} from '../Partials/AdminUi';

const PESO = '₱';
const DOT = ' · ';
const DASH = '–';

const CATEGORY = {
    academic: { label: 'Academic tutoring', color: '#FDE08A' },
    special: { label: 'Special teaching', color: '#F4906A' },
    arts: { label: 'Art lessons', color: '#8EDDDD' },
    home: { label: 'Home-based', color: '#FDF3D8' },
};
const ORDER = ['academic', 'special', 'arts', 'home'];
const SERVICE_LABEL = {
    academic: 'Academic Tutoring',
    special: 'Special Teaching',
    arts: 'Art Lesson',
    home: 'Home-based Session',
};
const STATUS_FILTERS = [['all', 'All'], ['pending', 'Unpaid'], ['paid', 'Paid'], ['refunded', 'Refunded']];
const PAGE_SIZE = 15;

const isRefunded = (p) => Boolean(p.refunded_at);
const compact = (value) => (value >= 1000 ? PESO + value / 1000 + 'k' : PESO + value);
const hoursLabel = (hours) => (Number(hours) === 1 ? '1 hr' : Number(hours) + ' hrs');

function rateApplied(p) {
    if (p.category === 'special') return 'Flat rate';
    if (p.category === 'arts') return 'Course rate';
    if (p.rate === null || p.rate === undefined) return '-';
    return money(p.rate) + '/hr' + (p.category === 'home' ? ' + fare' : '');
}

function describe(p) {
    const parts = [];
    const timed = p.category === 'academic' || p.category === 'home';
    if (timed && p.grade) parts.push(p.grade);
    if (p.subject) parts.push(p.subject);
    const base = parts.join(DOT);
    if (timed) return base + ' (' + hoursLabel(p.hours) + ')';
    return base + DOT + (p.session_type === 'class' ? 'Class' : '1-on-1');
}

function scale(max) {
    if (max <= 0) return { top: 1000, step: 250 };
    const raw = max / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    return { top: step * 4, step };
}

// Print only one part of the page: the revenue card or the open invoice.
function printPart(part) {
    document.body.dataset.print = part;
    const clear = () => { delete document.body.dataset.print; window.removeEventListener('afterprint', clear); };
    window.addEventListener('afterprint', clear);
    window.print();
}

const PRINT_CSS = `@media print {
  body[data-print] * { visibility: hidden !important; }
  body[data-print="revenue"] #revenue-print, body[data-print="revenue"] #revenue-print * ,
  body[data-print="invoice"] #invoice-print, body[data-print="invoice"] #invoice-print * { visibility: visible !important; }
  body[data-print="revenue"] #revenue-print, body[data-print="invoice"] #invoice-print { position: fixed; left: 0; top: 0; width: 100%; border: 1px solid #000; }
}`;

// Drawn at the card's real width (not a scaled viewBox), so labels stay readable on phones.
// Tap or hover a bar to see its numbers below the chart.
function RevenueChart({ data }) {
    const [ref, W] = useWidth();
    const [active, setActive] = useState(null);
    const labels = data.labels;
    const series = data.series;
    const totals = labels.map((_, i) => ORDER.reduce((sum, key) => sum + Number((series[key] || [])[i] || 0), 0));
    const { top, step } = scale(Math.max(0, ...totals));
    const narrow = W < 480;
    const H = narrow ? 220 : 280;
    const L = narrow ? 42 : 60;
    const R = 8;
    const T = 12;
    const B = 30;
    const innerW = Math.max(0, W - L - R);
    const innerH = H - T - B;
    const slot = innerW / Math.max(labels.length, 1);
    const barW = Math.min(56, slot * 0.55);
    const y = (value) => T + innerH - (value / top) * innerH;
    const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
    const shown = active ?? labels.length - 1;

    return (
        <div>
            <div ref={ref} style={{ height: H }} onMouseLeave={() => setActive(null)}>
                {W > 0 && (
                    <svg width={W} height={H} role="img" aria-label="Revenue by category">
                        {ticks.map((tick) => (
                            <g key={tick}>
                                <line x1={L} x2={W - R} y1={y(tick)} y2={y(tick)} stroke="#D7DEDD" strokeWidth="1" />
                                <text x={L - 6} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#4B5563">{compact(tick)}</text>
                            </g>
                        ))}
                        {labels.map((label, i) => {
                            let acc = 0;
                            const x = L + slot * i + (slot - barW) / 2;
                            return (
                                <g key={label + i} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} className="cursor-pointer">
                                    <rect x={L + slot * i} y={T} width={slot} height={innerH} fill={shown === i ? '#F4F8F8' : 'transparent'} />
                                    {ORDER.map((key) => {
                                        const value = Number((series[key] || [])[i] || 0);
                                        if (value <= 0) return null;
                                        const rect = <rect key={key} x={x} y={y(acc + value)} width={barW} height={y(acc) - y(acc + value)} fill={CATEGORY[key].color} stroke="#222" strokeWidth="0.8" />;
                                        acc += value;
                                        return rect;
                                    })}
                                    <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="#1c1c1c" fontWeight={shown === i ? 700 : 400}>{label}</text>
                                </g>
                            );
                        })}
                    </svg>
                )}
            </div>
            <div className="mt-2 rounded-2xl border border-black/15 bg-[#F7FAF0] px-3 py-2 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">{labels[shown]}</span>
                    <span className="font-semibold">{money(totals[shown] || 0)}</span>
                </div>
                <div className="mt-1 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
                    {ORDER.map((key) => (
                        <span key={key} className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-black/40" style={{ backgroundColor: CATEGORY[key].color }} />{CATEGORY[key].label}</span>
                            <span className="tabular-nums">{money((series[key] || [])[shown] || 0)}</span>
                        </span>
                    ))}
                </div>
            </div>
            <p className="mt-1 text-xs text-gray-600 print:hidden">Tap or hover a bar to see its numbers.</p>
        </div>
    );
}

function RateCard({ rates, tutors = [], tutorRates = {} }) {
    const bands = (rates && rates.bands) || [];
    // Fallbacks only matter if the standard rates are missing (see StandardRates).
    const stdSpecial = rates ? rates.special_teaching_per_session : 500;
    const stdHome = rates ? rates.home_minimum_per_hour : 350;
    const arts = (rates && rates.arts) || { drawing: 1200, painting: 1500 };
    const [tutorId, setTutorId] = useState('');
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({});
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(null);

    const custom = tutorId ? tutorRates[tutorId] || null : null;
    const own = (band, key) => {
        const row = custom && custom.bands && custom.bands[band.min];
        return row && row[key] !== undefined && row[key] !== null ? Number(row[key]) : null;
    };
    const pick = (band, key) => (own(band, key) !== null ? own(band, key) : band[key]);
    const special = custom && custom.special !== undefined && custom.special !== null ? Number(custom.special) : stdSpecial;
    const home = custom && custom.home !== undefined && custom.home !== null ? Number(custom.home) : stdHome;
    const tutorName = (tutors.find((t) => String(t.id) === String(tutorId)) || {}).name;

    const begin = () => {
        const next = { special: String(special), home: String(home) };
        bands.forEach((b) => {
            next['r' + b.min] = String(pick(b, 'regular'));
            next['c' + b.min] = String(pick(b, 'core'));
        });
        setForm(next);
        setErrors({});
        setEditing(true);
    };

    const choose = (value) => {
        setTutorId(value);
        setEditing(false);
        setErrors({});
    };

    const save = () => {
        const payload = { bands: {}, special: form.special, home: form.home };
        bands.forEach((b) => {
            payload.bands[b.min] = { regular: form['r' + b.min], core: form['c' + b.min] };
        });
        setBusy('save');
        router.put(route('admin.tutor-rates.update', tutorId), payload, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
            onError: setErrors,
            onFinish: () => setBusy(null),
        });
    };

    const reset = async () => {
        const yes = await confirmAction({
            title: 'Use the standard rates?',
            message: tutorName + '’s custom rates will be removed, and new bookings will use the standard rates.',
            confirmLabel: 'Yes, use standard rates',
        });
        if (!yes) return;
        setBusy('reset');
        setErrors({});
        router.delete(route('admin.tutor-rates.destroy', tutorId), {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
            onError: setErrors,
            onFinish: () => setBusy(null),
        });
    };

    const box = (name, label) => (
        <label className="flex items-center gap-1">
            <span className="sr-only">{label}</span>
            <span aria-hidden="true">{PESO}</span>
            <input
                type="text"
                inputMode="decimal"
                value={form[name] === undefined ? '' : form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value.replace(/[^0-9.]/g, '') })}
                className="w-full min-w-0 rounded-lg border-[1.5px] border-black bg-[#E8F6F8] px-2 py-1.5 text-base focus:border-[#006B6B] focus:ring-[#006B6B]"
            />
        </label>
    );

    const error = Object.values(errors)[0];
    const ROW = 'grid grid-cols-2 items-center gap-x-3 gap-y-1 border-t border-black/30 px-4 py-3 sm:grid-cols-3 sm:px-6';
    const CELL_LABEL = 'block text-xs text-gray-600 sm:hidden';

    return (
        <Card title="Rate card" subtitle="Applied automatically when a session is booked" tint="bg-[#B3DFDF]" bodyClass="">
            <div className="space-y-3 px-4 py-4 sm:px-6">
                <label className="block text-sm font-semibold text-gray-800">Rates for
                    <select value={tutorId} onChange={(e) => choose(e.target.value)} className={INPUT + ' mt-1'}>
                        <option value="">Standard rate card</option>
                        {tutors.map((t) => (
                            <option key={t.id} value={t.id}>{t.name}{tutorRates[t.id] ? ' (custom rates)' : ''}</option>
                        ))}
                    </select>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                    {!editing && (
                        <Button variant="secondary" size="sm" icon="edit" disabled={!tutorId} onClick={begin}>Edit rates</Button>
                    )}
                    {editing && (
                        <>
                            <Button variant="secondary" size="sm" icon="close" disabled={busy !== null} onClick={() => setEditing(false)}>Cancel</Button>
                            <Button size="sm" icon="check" busy={busy === 'save'} busyLabel="Saving..." onClick={save}>Save rates</Button>
                        </>
                    )}
                    {custom && !editing && (
                        <Button variant="ghost" size="sm" icon="refresh" busy={busy === 'reset'} busyLabel="Resetting..." onClick={reset}>Use standard rates</Button>
                    )}
                </div>
                {!tutorId && <p className="text-sm text-gray-700">Choose a tutor to edit their rates. The standard card applies to everyone else.</p>}
                <InlineError message={error} />
            </div>
            <div className="text-sm sm:text-base">
                <div className="hidden grid-cols-3 gap-3 border-t border-black/30 bg-[#EAF1D1] px-6 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 sm:grid">
                    <span>Grade level</span>
                    <span>Regular</span>
                    <span>Math / Sci / Eng</span>
                </div>
                {bands.map((band) => (
                    <div key={band.min} className={ROW}>
                        <span className="col-span-2 font-semibold sm:col-span-1 sm:font-normal">Grades {band.min}{DASH}{band.max}</span>
                        <div><span className={CELL_LABEL}>Regular</span>{editing ? box('r' + band.min, 'Regular rate') : <span>{PESO}{pick(band, 'regular')}/hr</span>}</div>
                        <div><span className={CELL_LABEL}>Math / Sci / Eng</span>{editing ? box('c' + band.min, 'Math, Science, English rate') : <span>{PESO}{pick(band, 'core')}/hr</span>}</div>
                    </div>
                ))}
                <div className={ROW}>
                    <span className="sm:col-span-2">Special Teaching (special needs)</span>
                    {editing ? box('special', 'Special teaching rate') : <span>{PESO}{special}/session</span>}
                </div>
                <div className={ROW}>
                    <span>Drawing<br />Painting</span>
                    <span className="sm:col-span-2">{PESO}{arts.drawing}/session<br />{PESO}{arts.painting}/session<br /><span className="text-xs text-gray-600">1-on-1 or class, per head</span></span>
                </div>
                <div className={ROW}>
                    <span className="sm:col-span-2">Private / home-based</span>
                    {editing ? box('home', 'Home-based minimum rate') : <span>min {PESO}{home}/hr</span>}
                </div>
                <p className="m-4 rounded-2xl border border-black/30 bg-[#EAF1D1] p-3 text-sm">
                    Private / home-based teaching starts at {PESO}{home}/hr and adds transportation fare, confirmed with the parent before the session.
                </p>
            </div>
        </Card>
    );
}

function InvoiceModal({ payment, onClose }) {
    if (!payment) return null;

    const rows = [
        ['Invoice no.', payment.invoice],
        ['Date', formatDate(payment.date)],
        ['Student', payment.student || '-'],
        ['Parent', payment.parent || '-'],
        ['Tutor', payment.tutor || '-'],
        ['Service', SERVICE_LABEL[payment.category] + (payment.subject ? DOT + payment.subject : '')],
        ['Session', payment.session_date ? formatDate(payment.session_date) + DOT + fmtTimeRange(payment.start_time, payment.end_time) : '-'],
        ['Rate applied', rateApplied(payment)],
        payment.method && ['Payment method', payment.method],
        payment.reference && ['Reference', payment.reference],
        payment.paid_at && ['Paid on', fmtDateTime(payment.paid_at)],
        isRefunded(payment) && ['Refunded on', fmtDateTime(payment.refunded_at) + (payment.refund_reference ? DOT + payment.refund_reference : '')],
    ];

    return (
        <>
            <div id="invoice-print">
                <ModalHeader title="Invoice" subtitle={'Happy Kid Arts and Tutorials' + DOT + payment.invoice} onClose={onClose} />
                <div className="space-y-3 px-5 py-5 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                        <PaymentBadge status={payment.status} refunded={isRefunded(payment)} />
                        <span className="font-display text-2xl font-bold">{moneyExact(payment.amount)}</span>
                    </div>
                    <DetailList rows={rows} />
                </div>
            </div>
            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>Close</Button>
                <Button variant="soft" icon="download" onClick={() => printPart('invoice')}>Print</Button>
            </ModalFooter>
        </>
    );
}

// Buttons for one invoice. Each row has its own busy state.
function InvoiceActions({ payment: p, onView }) {
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState('');
    const pending = p.status === 'pending';

    const details = [
        ['Student', p.student || '-'],
        ['Subject', p.subject || '-'],
        ['Tutor', p.tutor || '-'],
        ['Amount', moneyExact(p.amount)],
    ];

    const send = (key, url, data) => {
        setBusy(key);
        setError('');
        router.patch(url, data, {
            preserveScroll: true,
            onError: (e) => setError(inlineError(e) || ''),
            onFinish: () => setBusy(null),
        });
    };

    const cashPaid = async () => {
        const who = await confirmAction({
            title: 'Record this cash payment?',
            message: 'Only do this once the cash is in hand. Who received it?',
            details,
            choices: [{ label: 'Received by owner', value: 'owner' }, { label: 'Received by tutor', value: 'tutor' }],
        });
        if (who) send('cash', route('admin.payments.cash', p.id), { received_by: who });
    };

    const markPaid = async () => {
        const yes = await confirmAction({
            title: 'Mark this payment as paid?',
            message: 'Only do this after the money has been received. The parent and tutor will be notified.',
            details,
            confirmLabel: 'Yes, mark as paid',
        });
        if (yes) send('paid', route('admin.payments.mark-paid', p.id), {});
    };

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
                {pending && (
                    <>
                        <Button size="sm" variant="soft" icon="check" busy={busy === 'paid'} busyLabel="Saving..." disabled={busy !== null} onClick={markPaid}>Mark paid</Button>
                        <Button size="sm" variant="secondary" icon="wallet" busy={busy === 'cash'} busyLabel="Saving..." disabled={busy !== null} onClick={cashPaid}>Cash received</Button>
                    </>
                )}
                <Button size="sm" variant="secondary" icon="receipt" onClick={() => onView(p)}>View invoice</Button>
            </div>
            <InlineError message={error} />
        </div>
    );
}

function matches(p, filter, needle) {
    const status = isRefunded(p) ? 'refunded' : p.status;
    if (filter !== 'all' && status !== filter) return false;
    if (!needle) return true;
    return [p.student, p.parent, p.tutor, p.invoice, p.subject].join(' ').toLowerCase().includes(needle);
}

export default function Index({ payments = [], charts, totals = {}, rates, tutors = [], tutorRates = {} }) {
    const [range, setRange] = useState('week');
    const [invoiceId, setInvoiceId] = useState(null);
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const data = charts[range];
    const invoice = payments.find((p) => p.id === invoiceId) || null;

    const needle = query.trim().toLowerCase();
    const shown = payments.filter((p) => matches(p, filter, needle));
    const pager = usePager(shown, PAGE_SIZE);
    const unpaidCount = payments.filter((p) => p.status === 'pending').length;

    // Go back to the first page whenever the filter or search changes.
    const { setPage } = pager;
    useEffect(() => setPage(0), [filter, needle, setPage]);

    return (
        <AuthenticatedLayout
            header={<PageHeader title="Payments" subtitle="Invoices, revenue by category and the rate card" />}
        >
            <Head title="Payments" />
            <style>{PRINT_CSS}</style>

            <div className={PAGE}>
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                    <Card
                        id="revenue-print"
                        className="lg:col-span-3"
                        title="Revenue by category"
                        subtitle={'Paid amounts, refunds left out' + DOT + 'last ' + data.labels.length + ' ' + (range === 'week' ? 'weeks' : 'months')}
                        action={
                            <div className="flex flex-wrap items-center gap-2 print:hidden">
                                <Segmented label="Group by" value={range} onChange={setRange} options={[['week', 'By week'], ['month', 'By month']]} />
                                <Button variant="secondary" size="sm" icon="download" onClick={() => printPart('revenue')}>Print</Button>
                            </div>
                        }
                    >
                        <p className="mb-2 hidden text-sm print:block">Happy Kid Arts and Tutorials{DOT}Revenue report{DOT}Printed {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                        <RevenueChart data={data} />
                        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-black/20 pt-4">
                            <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-700">Collected, last 30 days</dt>
                                <dd className="font-display text-xl font-bold">{money(totals.collected)}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-700">Unpaid, all open bookings</dt>
                                <dd className="font-display text-xl font-bold">{money(totals.pending)}</dd>
                            </div>
                        </dl>
                    </Card>

                    <div className="lg:col-span-2">
                        <RateCard rates={rates} tutors={tutors} tutorRates={tutorRates} />
                    </div>
                </div>

                <Card
                    title="Invoices"
                    subtitle={payments.length + ' ' + (payments.length === 1 ? 'invoice' : 'invoices') + ', all time' + DOT + unpaidCount + ' unpaid'}
                    bodyClass=""
                >
                    <div className="flex flex-col gap-3 border-b border-black/15 px-4 py-3 sm:px-6 md:flex-row md:items-center">
                        <SearchInput value={query} onChange={setQuery} placeholder="Search student, parent, tutor or invoice no." className="w-full md:max-w-sm" />
                        <Segmented label="Filter by status" value={filter} onChange={setFilter} options={STATUS_FILTERS} />
                    </div>

                    {shown.length === 0 ? (
                        <EmptyState icon="receipt" title={payments.length === 0 ? 'No payments yet' : 'No invoices match'}>
                            {payments.length === 0 ? 'Invoices appear here when parents book sessions.' : 'Try another search or status.'}
                        </EmptyState>
                    ) : (
                        <>
                            {/* Phones: one card per invoice */}
                            <ul className="divide-y divide-black/15 md:hidden">
                                {pager.rows.map((p) => (
                                    <li key={p.id} data-focus={'payment-' + p.id} className="space-y-2 px-4 py-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold">{p.student || '-'}</p>
                                                <p className="text-xs text-gray-600">{p.invoice}{DOT}{formatDate(p.date)}</p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="font-semibold">{money(p.amount)}</p>
                                                <PaymentBadge status={p.status} refunded={isRefunded(p)} />
                                            </div>
                                        </div>
                                        <p className="text-sm text-gray-700">{SERVICE_LABEL[p.category]}{DOT}{describe(p)}</p>
                                        <p className="text-xs text-gray-600">Rate applied: {rateApplied(p)}</p>
                                        <InvoiceActions payment={p} onView={(x) => setInvoiceId(x.id)} />
                                    </li>
                                ))}
                            </ul>

                            {/* Tablets and up: table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-sm">
                                    <thead className={THEAD}>
                                        <tr>
                                            <th className={TH + ' pl-6'}>Student</th>
                                            <th className={TH}>Service</th>
                                            <th className={TH + ' hidden xl:table-cell'}>Rate applied</th>
                                            <th className={TH + ' text-right'}>Amount</th>
                                            <th className={TH}>Date</th>
                                            <th className={TH}>Status</th>
                                            <th className={TH + ' pr-6'}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-black/15">
                                        {pager.rows.map((p) => (
                                            <tr key={p.id} data-focus={'payment-' + p.id} className="align-top">
                                                <td className="px-4 py-3 pl-6">
                                                    <div className="font-semibold">{p.student || '-'}</div>
                                                    <div className="text-xs text-gray-600">{p.invoice}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div>{SERVICE_LABEL[p.category]}</div>
                                                    <div className="text-xs text-gray-600">{describe(p)}</div>
                                                </td>
                                                <td className="hidden px-4 py-3 xl:table-cell">{rateApplied(p)}</td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{money(p.amount)}</td>
                                                <td className="whitespace-nowrap px-4 py-3">{formatDate(p.date)}</td>
                                                <td className="px-4 py-3"><PaymentBadge status={p.status} refunded={isRefunded(p)} /></td>
                                                <td className="px-4 py-3 pr-6"><InvoiceActions payment={p} onView={(x) => setInvoiceId(x.id)} /></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pager pager={pager} noun="invoices" />
                        </>
                    )}
                </Card>
            </div>

            <Modal show={invoice !== null} onClose={() => setInvoiceId(null)} maxWidth="md">
                <InvoiceModal payment={invoice} onClose={() => setInvoiceId(null)} />
            </Modal>
        </AuthenticatedLayout>
    );
}
