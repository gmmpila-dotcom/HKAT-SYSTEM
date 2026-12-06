import { teacherName } from '@/utils/teacherName';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import CancelBooking from '@/Components/CancelBooking';
import Modal from '@/Components/Modal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { money, moneyExact, fmtTime, formatDate, PAYMENT_STATUS_LABEL } from '@/utils/format';
import { ReceiptBody } from '@/Pages/Parent/Receipt';

const DOT = ' · ';
const MASK = '••••';
const NAMES = { gcash: 'GCash', bpi: 'BPI Bank Transfer', cash: 'Cash' };
const BRAND = { gcash: '#2563C9', bpi: '#9E1B1B', cash: '#2F7D32' };
const FIELD = 'mt-1 block w-full rounded-2xl border-[1.5px] border-black bg-white px-4 py-3 focus:border-black focus:ring-0';
const RESERVE_NOTE = 'A session is reserved for your child once it is paid.';

// Same badge look for a payment status everywhere on this page.
const STATUS_STYLE = {
    pending: 'bg-[#FBE7A6] text-[#6B4E00]',
    paid: 'bg-[#BFEBC4] text-[#1D4A22]',
    refunded: 'bg-gray-200 text-gray-800',
    failed: 'bg-red-100 text-red-800',
};

function statusOf(payment) {
    if (payment.status === 'paid' && payment.refunded_at) return 'refunded';
    return payment.status;
}

function StatusBadge({ payment }) {
    const status = statusOf(payment);
    return (
        <span className={'inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-black/30 px-2.5 py-0.5 text-xs font-semibold ' + (STATUS_STYLE[status] || STATUS_STYLE.pending)}>
            {status === 'paid' && <Icon name="check" className="h-3 w-3" strokeWidth={2.6} />}
            {PAYMENT_STATUS_LABEL[status] || status}
        </span>
    );
}

function hoursLabel(hours) {
    return Number(hours) === 1 ? '1 hr' : Number(hours) + ' hrs';
}

function typeLabel(type) {
    return type === 'class' ? 'Class' : '1-on-1';
}

function isCash(payment) {
    return String(payment.method_label || '').startsWith('Cash');
}

function methodText(method) {
    if (!method) return '';
    if (method.type === 'cash') return 'Cash (paid to the owner or tutor)';
    return NAMES[method.type] + ' ' + MASK + ' ' + method.last4;
}

function serviceText(payment) {
    const s = payment.session || {};
    const b = payment.breakdown;
    const student = s.student_profile || {};
    if (b && b.kind === 'academic') return student.grade_level + DOT + s.subject + ' (' + hoursLabel(b.hours) + ')';
    return s.subject + DOT + typeLabel(s.session_type);
}

function rateApplied(payment) {
    const b = payment.breakdown;
    if (!b) return '-';
    if (b.kind === 'special') return 'Flat rate';
    if (b.kind === 'arts') return 'Flat per session';
    return money(b.hourly) + '/hr';
}

function baseFee(payment) {
    return Number(payment.amount) - Number(payment.tip_amount || 0);
}

function MethodBadge({ type, className = 'h-12 w-12 text-base' }) {
    const mark = type === 'gcash' ? 'G' : type === 'cash' ? '₱' : type === 'bpi' ? 'BPI' : null;
    return (
        <span className={'flex shrink-0 items-center justify-center rounded-xl border border-black bg-white font-bold ' + className} style={{ color: type ? BRAND[type] : '#555' }}>
            {mark || <Icon name="wallet" className="h-5 w-5" />}
        </span>
    );
}

// Pop-up frame used by every step of the payment flow.
function Sheet({ show = true, onClose, title, subtitle, icon, maxWidth = 'lg', children }) {
    return (
        <Modal show={show} onClose={onClose} maxWidth={maxWidth}>
            <div className="flex items-start justify-between gap-3 border-b border-black/15 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    {icon && (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#B3DFDF] text-[#006B6B]">
                            <Icon name={icon} className="h-5 w-5" strokeWidth={2} />
                        </span>
                    )}
                    <div className="min-w-0">
                        <h3 className="font-display text-xl font-bold sm:text-2xl">{title}</h3>
                        {subtitle && <p className="text-sm text-gray-700">{subtitle}</p>}
                    </div>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 rounded-full p-2 text-gray-700 hover:bg-black/5">
                    <Icon name="close" className="h-5 w-5" strokeWidth={2} />
                </button>
            </div>
            <div className="px-5 py-5 sm:px-6">{children}</div>
        </Modal>
    );
}

function Actions({ children }) {
    return <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{children}</div>;
}

function SummaryRows({ fee, tip, total, count = 1 }) {
    return (
        <div className="rounded-2xl border border-black/60 bg-[#FBF4DC] p-4">
            <div className="flex justify-between gap-4"><span>{count > 1 ? 'Session fees (' + count + ')' : 'Session fee'}</span><span>{moneyExact(fee)}</span></div>
            <div className="mt-1 flex justify-between gap-4"><span>Tip</span><span>{moneyExact(tip)}</span></div>
            <div className="mt-3 flex justify-between gap-4 border-t border-black/30 pt-3 text-lg font-bold"><span>Total</span><span>{moneyExact(total)}</span></div>
        </div>
    );
}

function TipModal({ payment, onClose }) {
    const presets = [50, 100, 200];
    const current = Number(payment.tip_amount || 0);
    const [choice, setChoice] = useState(current > 0 && !presets.includes(current) ? 'custom' : current || 50);
    const [custom, setCustom] = useState(current > 0 && !presets.includes(current) ? String(current) : '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const tip = choice === 'custom' ? Number(custom || 0) : Number(choice);
    const fee = baseFee(payment);

    const save = (value) => {
        setBusy(true);
        setError('');
        router.post(route('parent.payments.tip', payment.id), { tip: value }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: onClose,
            onError: (errors) => setError(errors.tip || errors.payment || 'Could not save the tip.'),
            onFinish: () => setBusy(false),
        });
    };

    const chip = (active) => 'min-h-[52px] rounded-2xl border-[1.5px] border-black text-lg font-semibold transition-colors ' + (active ? 'bg-[#B3DFDF]' : 'bg-white hover:bg-gray-50');

    return (
        <Sheet onClose={onClose} title="Add a tip for your tutor" subtitle="Optional. 100% of the tip goes to the tutor." icon="heart">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {presets.map((value) => (
                    <button key={value} type="button" onClick={() => setChoice(value)} className={chip(choice === value)}>{money(value)}</button>
                ))}
                <button type="button" onClick={() => setChoice('custom')} className={chip(choice === 'custom')}>Custom</button>
            </div>
            {choice === 'custom' && (
                <label className="mt-4 block">
                    <span className="text-sm font-semibold">Tip amount</span>
                    <input type="number" inputMode="decimal" min="0" max="5000" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Enter an amount" className={FIELD} />
                </label>
            )}
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
            <div className="mt-5"><SummaryRows fee={fee} tip={tip} total={fee + tip} /></div>
            <Actions>
                {current > 0 && (
                    <Button variant="ghost" className="sm:mr-auto" disabled={busy} onClick={() => save(0)}>Remove tip</Button>
                )}
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button busy={busy} busyLabel="Saving..." disabled={tip < 0} onClick={() => save(tip)}>{current > 0 ? 'Update tip' : 'Add tip'}</Button>
            </Actions>
        </Sheet>
    );
}

function MethodOption({ value, title, sub, selected, onSelect }) {
    return (
        <label className={'flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] px-4 py-3 transition-colors ' + (selected ? 'border-[#006B6B] bg-[#E6F4F4]' : 'border-black/30 bg-white hover:border-black/60')}>
            <input type="radio" name="pay-type" className="text-[#006B6B] focus:ring-[#006B6B]" checked={selected} onChange={() => onSelect(value)} />
            <MethodBadge type={value} className="h-10 w-10 text-sm" />
            <span className="min-w-0">
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-gray-600">{sub}</span>
            </span>
        </label>
    );
}

function MethodModal({ current, onSaved, onCancel }) {
    const [type, setType] = useState(current ? current.type : 'gcash');
    const [number, setNumber] = useState('');
    const [name, setName] = useState(current ? current.name || '' : '');
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const save = () => {
        setBusy(true);
        router.patch(route('parent.payment-method.update'), { type, number, name }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: onSaved,
            onError: setErrors,
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Sheet onClose={onCancel} title={current ? 'Change payment method' : 'Add a payment method'} subtitle="Used when you pay for your bookings" icon="wallet">
            {current && (
                <div className="mb-5 flex items-center gap-3 rounded-2xl bg-[#B3DFDF] p-3">
                    <MethodBadge type={current.type} className="h-10 w-10 text-sm" />
                    <div className="min-w-0">
                        <div className="truncate font-semibold">{methodText(current)}</div>
                        <div className="text-sm text-gray-700">On file{current.name ? DOT + current.name : ''}</div>
                    </div>
                </div>
            )}
            <div className="space-y-2" role="radiogroup" aria-label="Payment method">
                <MethodOption value="gcash" title="GCash" sub="Mobile wallet" selected={type === 'gcash'} onSelect={setType} />
                <MethodOption value="bpi" title="Bank transfer (BPI)" sub="Pay from your BPI account" selected={type === 'bpi'} onSelect={setType} />
                <MethodOption value="cash" title="Cash" sub="Pay the owner or tutor in person" selected={type === 'cash'} onSelect={setType} />
            </div>
            {type !== 'cash' ? (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                        <span className="text-sm font-semibold">{type === 'gcash' ? 'GCash number' : 'Account number'}</span>
                        <input value={number} inputMode="numeric" onChange={(e) => setNumber(e.target.value)} placeholder={type === 'gcash' ? '09XX XXX XXXX' : 'Account number'} className={FIELD} />
                        {errors.number && <span className="mt-1 block text-sm text-red-700">{errors.number}</span>}
                    </label>
                    <label className="block">
                        <span className="text-sm font-semibold">Account name</span>
                        <input value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
                        {errors.name && <span className="mt-1 block text-sm text-red-700">{errors.name}</span>}
                    </label>
                </div>
            ) : (
                <p className="mt-4 rounded-2xl bg-[#FBF4DC] p-3 text-sm text-gray-800">You hand the cash to the owner or your tutor. The admin records it, and then the session is reserved.</p>
            )}
            {errors.type && <p className="mt-2 text-sm text-red-700">{errors.type}</p>}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-600"><Icon name="lock" className="h-3.5 w-3.5" /> Only the last 4 digits are kept. The full number is never stored.</p>
            <Actions>
                <Button variant="secondary" onClick={onCancel}>Cancel</Button>
                <Button busy={busy} busyLabel="Saving..." onClick={save}>Save method</Button>
            </Actions>
        </Sheet>
    );
}

// Shown in place of a real payment page when PayMongo isn't set up.
function TestModeNote({ className = '' }) {
    return (
        <p className={'flex items-start gap-2 rounded-2xl border border-dashed border-[#B07A00] bg-[#FFF8DC] p-3 text-sm text-[#6B4E00] ' + className}>
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span><strong>Test mode.</strong> Online payments aren&rsquo;t switched on yet, so this is a sandbox checkout: nothing is charged to your account, and the session is marked as paid.</span>
        </p>
    );
}

function SummaryModal({ payment, method, online, onClose, onChange, onContinue }) {
    const count = payment.count || 1;
    const brand = method ? NAMES[method.type] : '';

    return (
        <Sheet
            onClose={onClose}
            title={online ? 'Pay securely online' : 'Pay with ' + brand}
            subtitle={count > 1 ? count + ' unpaid sessions' : serviceText(payment)}
            icon="card"
        >
            {!online && method && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-black/30 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <MethodBadge type={method.type} className="h-10 w-10 text-sm" />
                        <div className="min-w-0">
                            <div className="truncate font-semibold">{methodText(method)}</div>
                            {method.name && <div className="truncate text-sm text-gray-600">{method.name}</div>}
                        </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={onChange}>Change</Button>
                </div>
            )}
            <SummaryRows fee={baseFee(payment)} tip={Number(payment.tip_amount || 0)} total={Number(payment.amount)} count={count} />
            {online ? (
                <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[#E6F4F4] p-3 text-sm text-[#064E50]">
                    <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                    You&rsquo;ll go to the secure PayMongo checkout to pay with GCash, Maya or a card.
                </p>
            ) : (
                <TestModeNote className="mt-4" />
            )}
            <Actions>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button icon={online ? 'lock' : 'arrowRight'} onClick={onContinue}>{online ? 'Continue to checkout' : 'Continue'}</Button>
            </Actions>
        </Sheet>
    );
}

// Sandbox checkout screen for test mode.
function CheckoutModal({ payment, method, busy, error, onBack, onPay }) {
    const brand = BRAND[method.type];
    const count = payment.count || 1;

    return (
        <Modal show onClose={onBack} maxWidth="md">
            <div className="flex items-center gap-3 px-5 py-4 text-white" style={{ backgroundColor: brand }}>
                <button type="button" onClick={onBack} aria-label="Back" className="rounded-full p-1 hover:bg-white/15">
                    <Icon name="arrowLeft" className="h-5 w-5" strokeWidth={2.2} />
                </button>
                <span className="text-lg font-bold">{NAMES[method.type]}</span>
                <span className="ml-auto rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: brand }}>Test mode</span>
            </div>
            <div className="bg-[#F7FAFD] p-5 sm:p-6">
                <div className="rounded-2xl border border-black/20 bg-white p-4 text-center">
                    <div className="text-sm text-gray-600">Paying Happy Kid Arts and Tutorials</div>
                    <div className="mt-1 font-display text-3xl font-bold">{moneyExact(payment.amount)}</div>
                    <div className="text-sm text-gray-600">{count > 1 ? count + ' sessions' : serviceText(payment)}</div>
                </div>
                <dl className="mt-4 space-y-1 rounded-2xl border border-black/20 bg-white p-4 text-sm">
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">From</dt><dd className="text-right">{methodText(method)}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Test reference</dt><dd className="text-right">TEST-{String(payment.id).padStart(6, '0')}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Total</dt><dd className="text-right font-semibold">{moneyExact(payment.amount)}</dd></div>
                </dl>
                <TestModeNote className="mt-4" />
                {error && <p role="alert" className="mt-3 text-center text-sm text-red-700">{error}</p>}
                <button
                    type="button"
                    disabled={busy}
                    onClick={onPay}
                    className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-lg font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    style={{ backgroundColor: brand }}
                >
                    {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
                    {busy ? 'Processing...' : 'Pay ' + moneyExact(payment.amount)}
                </button>
            </div>
        </Modal>
    );
}

function SuccessModal({ done, payments, onDone, onReceipt }) {
    const paid = done.ids.map((id) => payments.find((p) => p.id === id)).filter(Boolean);
    const single = paid.length === 1 ? paid[0] : null;
    const total = paid.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const s = single ? single.session || {} : {};

    return (
        <Modal show onClose={onDone} maxWidth="md">
            <div className="p-6 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#BFEBC4] text-[#1D4A22]">
                    <Icon name="checkCircle" className="h-9 w-9" strokeWidth={2} />
                </span>
                <h3 className="mt-3 font-display text-2xl font-bold">{paid.length > 1 ? paid.length + ' payments successful' : 'Payment successful'}</h3>
                <p className="text-gray-700">
                    {paid.length > 1 ? 'All ' + paid.length + ' sessions are paid and reserved.' : 'Paid with ' + (single?.method_label || 'the studio') + '.'}
                </p>
                <dl className="mt-5 space-y-1.5 rounded-2xl border border-black/30 p-4 text-left text-sm">
                    {single ? (
                        <>
                            <div className="flex justify-between gap-4"><dt className="text-gray-600">Tutor</dt><dd className="text-right">{s.tutor?.name ? teacherName(s.tutor.name) : '-'}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-gray-600">Service</dt><dd className="text-right">{serviceText(single)}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-gray-600">Date &amp; time</dt><dd className="text-right">{formatDate(s.session_date) + DOT + fmtTime(s.start_time)}</dd></div>
                            <div className="flex justify-between gap-4"><dt className="text-gray-600">Reference</dt><dd className="break-all text-right">{single.transaction_reference || '-'}</dd></div>
                        </>
                    ) : (
                        paid.map((p) => (
                            <div key={p.id} className="flex justify-between gap-4"><dt className="min-w-0 text-gray-700">{serviceText(p)}</dt><dd className="shrink-0 text-right">{moneyExact(p.amount)}</dd></div>
                        ))
                    )}
                    <div className="mt-2 flex justify-between gap-4 border-t border-black/20 pt-2 text-base font-bold"><dt>Total paid</dt><dd>{moneyExact(total)}</dd></div>
                </dl>
                <Actions>
                    {single?.receipt && <Button variant="secondary" icon="receipt" onClick={() => onReceipt(single)}>View receipt</Button>}
                    <Button onClick={onDone}>Done</Button>
                </Actions>
            </div>
        </Modal>
    );
}

function CashModal({ payment, ids, onClose, onChange, onSent }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const requested = ids ? ids.length === 0 : isCash(payment);
    const count = payment.count || 1;

    const send = () => {
        setBusy(true);
        setError('');
        postEach(ids || [payment.id], 'parent.payments.cash-request', () => {
            setBusy(false);
            onSent();
        }, (e) => {
            setBusy(false);
            setError(e.payment || 'Could not send the request.');
        });
    };

    return (
        <Sheet onClose={onClose} title="Pay with cash" subtitle="Hand the cash to the owner or your tutor" icon="wallet">
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-black/30 p-3">
                <div className="flex items-center gap-3">
                    <MethodBadge type="cash" className="h-10 w-10 text-sm" />
                    <span className="font-semibold">Cash payment</span>
                </div>
                <Button variant="ghost" size="sm" onClick={onChange}>Change</Button>
            </div>
            <SummaryRows fee={baseFee(payment)} tip={Number(payment.tip_amount || 0)} total={Number(payment.amount)} count={count} />
            <p className="mt-4 rounded-2xl bg-[#E6F4F4] p-3 text-sm text-[#064E50]">
                {requested
                    ? 'Your request was sent. The session is reserved once the admin records the cash.'
                    : 'Send a request so the admin knows to expect cash. The session is reserved once the admin records it.'}
            </p>
            {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
            <Actions>
                <Button variant="secondary" onClick={onClose}>Close</Button>
                <Button icon={requested ? 'check' : 'send'} busy={busy} busyLabel="Sending..." disabled={requested} onClick={send}>
                    {requested ? 'Requested' : 'Request cash payment'}
                </Button>
            </Actions>
        </Sheet>
    );
}

// Sends one request per payment, in order, keeping this page's state between them.
function postEach(ids, name, done, fail) {
    if (ids.length === 0) { done(); return; }
    router.post(route(name, ids[0]), {}, {
        preserveScroll: true,
        preserveState: true,
        onSuccess: () => postEach(ids.slice(1), name, done, fail),
        onError: fail,
    });
}

function UnpaidList({ payments, multiChild, payAllLabel, onTip, onPay, onPayAll, cashMethod }) {
    const total = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const count = payments.length;

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-black/30 bg-[#B3DFDF] px-4 py-4 sm:px-6">
                <div>
                    <h2 className="font-display text-xl font-bold sm:text-2xl">Unpaid sessions</h2>
                    <p className="text-sm text-gray-700">{count} {count === 1 ? 'session' : 'sessions'}{DOT}new bookings are added here automatically</p>
                </div>
            </div>
            <ul>
                {payments.map((payment) => {
                    const b = payment.breakdown;
                    const s = payment.session || {};
                    const fee = baseFee(payment);
                    const tip = Number(payment.tip_amount || 0);
                    const timed = b && b.kind === 'academic';
                    const cash = isCash(payment);
                    const when = [
                        multiChild ? s.student_profile?.student_name : null,
                        s.session_date ? formatDate(s.session_date) : null,
                        s.start_time ? fmtTime(s.start_time) : null,
                        s.tutor?.name ? teacherName(s.tutor.name) : null,
                    ].filter(Boolean).join(DOT);
                    const band = timed ? b.band + DOT + (b.core ? 'special subject' : 'regular subject') : '';

                    return (
                        <li key={payment.id} data-focus={'payment-' + payment.id} className="border-b border-black/15 px-4 py-4 last:border-b-0 sm:px-6">
                            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                                <div className="min-w-0">
                                    <div className="font-display text-lg font-semibold">{serviceText(payment)}</div>
                                    <div className="text-sm text-gray-700">{when}</div>
                                    {band && <div className="text-xs text-gray-600">{band}</div>}
                                </div>
                                <span className="whitespace-nowrap text-sm text-gray-700">{rateApplied(payment)}</span>
                            </div>
                            <dl className="mt-3 space-y-1.5 rounded-2xl bg-[#FBF4DC] px-4 py-3 text-sm sm:text-base">
                                <div className="flex justify-between gap-4"><dt>{timed ? 'Duration × ' + hoursLabel(b.hours) : 'Session fee'}</dt><dd>{moneyExact(fee)}</dd></div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <dt className="min-w-0">Tip for tutor <span className="text-gray-600">(optional)</span></dt>
                                    <dd className="flex items-center gap-2">
                                        <span>{moneyExact(tip)}</span>
                                        <Button variant="secondary" size="sm" icon={tip > 0 ? 'edit' : 'heart'} className="!min-h-[32px] !px-3 !py-1" onClick={() => onTip(payment)}>
                                            {tip > 0 ? 'Change' : 'Add tip'}
                                        </Button>
                                    </dd>
                                </div>
                                <div className="flex justify-between gap-4 border-t border-black/20 pt-2 font-bold"><dt>Subtotal</dt><dd>{moneyExact(payment.amount)}</dd></div>
                            </dl>
                            {cash && (
                                <p className="mt-2 flex items-center gap-2 rounded-xl bg-[#FBE7A6] px-3 py-2 text-sm text-[#6B4E00]">
                                    <Icon name="clock" className="h-4 w-4 shrink-0" /> Cash requested. Waiting for the admin to record it.
                                </p>
                            )}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                {s.status === 'pending' ? (
                                    <CancelBooking sessionId={s.id} summary={s.subject + DOT + formatDate(s.session_date) + DOT + fmtTime(s.start_time)} />
                                ) : <span />}
                                <Button
                                    variant={cash ? 'secondary' : 'primary'}
                                    size="sm"
                                    icon={cash ? 'clock' : cashMethod ? 'wallet' : 'card'}
                                    onClick={() => onPay(payment)}
                                    className="w-full sm:w-auto"
                                >
                                    {cash ? 'Cash requested' : cashMethod ? 'Pay ' + money(payment.amount) + ' in cash' : 'Pay ' + money(payment.amount)}
                                </Button>
                            </div>
                        </li>
                    );
                })}
            </ul>
            <div className="border-t-[1.5px] border-black bg-[#EAF1D1] px-4 py-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div className="text-sm text-gray-700">Total due</div>
                        <div className="font-display text-2xl font-bold">{moneyExact(total)}</div>
                    </div>
                    {payAllLabel && <Button icon="card" onClick={onPayAll} className="w-full sm:w-auto">{payAllLabel}</Button>}
                </div>
                <p className="mt-3 flex items-start gap-2 text-sm text-gray-700">
                    <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{RESERVE_NOTE}{payAllLabel ? '' : count > 1 ? ' Each session is paid on its own at checkout.' : ''}</span>
                </p>
            </div>
        </section>
    );
}

function SummaryTile({ label, value, note, tone = 'bg-white' }) {
    return (
        <div className={'rounded-3xl border-[1.5px] border-black px-5 py-4 ' + tone}>
            <div className="text-sm text-gray-700">{label}</div>
            <div className="font-display text-2xl font-bold sm:text-3xl">{value}</div>
            {note && <div className="text-xs text-gray-600">{note}</div>}
        </div>
    );
}

function History({ payments, onReceipt }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="border-b border-black/30 bg-[#B3DFDF] px-4 py-4 sm:px-6">
                <h2 className="font-display text-xl font-bold sm:text-2xl">Payment history</h2>
                <p className="text-sm text-gray-700">{payments.length} {payments.length === 1 ? 'record' : 'records'}</p>
            </div>
            {payments.length === 0 ? (
                <p className="px-4 py-5 text-gray-800 sm:px-6">No payments yet.</p>
            ) : (
                <>
                    {/* Phones: one card per payment. */}
                    <ul className="divide-y divide-black/15 sm:hidden">
                        {payments.map((payment) => (
                            <li key={payment.id} data-focus={'payment-' + payment.id} className="px-4 py-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="font-semibold">{serviceText(payment)}</div>
                                        <div className="text-sm text-gray-600">{formatDate(payment.paid_at || payment.created_at)}{DOT}{rateApplied(payment)}</div>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <div className="font-semibold">{moneyExact(payment.amount)}</div>
                                        <StatusBadge payment={payment} />
                                    </div>
                                </div>
                                {payment.receipt && (
                                    <Button variant="ghost" size="sm" icon="receipt" className="-ml-3 mt-1 text-[#006B6B]" onClick={() => onReceipt(payment)}>View receipt</Button>
                                )}
                            </li>
                        ))}
                    </ul>
                    {/* Tablets and up: a table. */}
                    <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-left text-sm lg:text-base">
                            <thead className="bg-[#EAF1D1] text-xs uppercase tracking-wider text-gray-700">
                                <tr>
                                    <th scope="col" className="px-6 py-3 font-semibold">Date</th>
                                    <th scope="col" className="px-3 py-3 font-semibold">Service</th>
                                    <th scope="col" className="hidden px-3 py-3 font-semibold md:table-cell">Rate</th>
                                    <th scope="col" className="px-3 py-3 text-right font-semibold">Amount</th>
                                    <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-6 py-3 font-semibold"><span className="sr-only">Receipt</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/15">
                                {payments.map((payment) => (
                                    <tr key={payment.id} data-focus={'payment-' + payment.id} className="hover:bg-[#FBF4DC]/60">
                                        <td className="whitespace-nowrap px-6 py-3">{formatDate(payment.paid_at || payment.created_at)}</td>
                                        <td className="px-3 py-3">{serviceText(payment)}</td>
                                        <td className="hidden whitespace-nowrap px-3 py-3 md:table-cell">{rateApplied(payment)}</td>
                                        <td className="whitespace-nowrap px-3 py-3 text-right font-semibold">{moneyExact(payment.amount)}</td>
                                        <td className="px-3 py-3"><StatusBadge payment={payment} /></td>
                                        <td className="px-6 py-3 text-right">
                                            {payment.receipt ? (
                                                <Button variant="secondary" size="sm" icon="receipt" className="!min-h-[32px]" onClick={() => onReceipt(payment)}>Receipt</Button>
                                            ) : <span className="text-gray-400">-</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    );
}

export default function Index({ payments = [], totalDue = 0, totalPaid = 0, onlinePaymentsEnabled = false, flashStatus, flashPaid = null, paymentMethod = null, bookedSession = null }) {
    const errors = usePage().props.errors || {};
    const [modal, setModal] = useState(null); // 'tip' | 'method' | 'pay' | 'checkout'
    const [target, setTarget] = useState(null); // a payment, or 'all'
    const [busy, setBusy] = useState(false);
    const [flowError, setFlowError] = useState('');
    const [done, setDone] = useState(flashPaid ? { ids: [flashPaid] } : null);
    const [receiptOf, setReceiptOf] = useState(null);

    const pending = payments.filter((p) => p.status === 'pending');
    const cashMethod = paymentMethod?.type === 'cash';
    const combined = pending.length === 0 ? null : {
        id: pending[0].id,
        count: pending.length,
        amount: pending.reduce((sum, p) => sum + Number(p.amount || 0), 0),
        tip_amount: pending.reduce((sum, p) => sum + Number(p.tip_amount || 0), 0),
    };
    const cashIds = pending.filter((p) => !isCash(p)).map((p) => p.id);
    const children = [...new Set(payments.map((p) => p.session?.student_profile?.student_name).filter(Boolean))];
    const subtitle = (children.length ? children.join(', ') + DOT : '') + 'All amounts follow the published rate card';

    // Paying several at once: a real loop in test mode or for cash requests.
    // Online checkout (PayMongo) takes one payment per checkout, so each row has its own Pay button.
    const canPayAll = pending.length > 1 && (!onlinePaymentsEnabled || cashMethod);
    const payAllLabel = !canPayAll ? null : cashMethod ? 'Request cash for all ' + pending.length : 'Pay all ' + pending.length + DOT + money(combined.amount);

    const live = target === 'all' ? combined : target ? payments.find((p) => p.id === target.id) || target : null;

    const startPay = (payment) => {
        setTarget(payment);
        setFlowError('');
        setModal('pay');
    };

    const close = () => {
        setModal(null);
        setFlowError('');
    };

    const payDemo = () => {
        const ids = target === 'all' ? pending.map((p) => p.id) : [live.id];
        setBusy(true);
        setFlowError('');
        postEach(ids, 'parent.payments.demo', () => {
            setBusy(false);
            setModal(null);
            setDone({ ids });
        }, (e) => {
            setBusy(false);
            setFlowError(e.payment || 'Payment failed.');
        });
    };

    const checkoutOnline = () => router.post(route('parent.payments.checkout', live.id));

    // Which step of "Pay" to show depends on what is set up right now.
    let payStep = null;
    if (modal === 'pay' && live) {
        payStep = cashMethod ? 'cash' : onlinePaymentsEnabled || paymentMethod ? 'summary' : 'method';
    }

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Billing</h1>
                    <p className="text-gray-800">{subtitle}</p>
                </div>
            }
        >
            <Head title="Billing" />

            <div className="space-y-6 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {flashStatus === 'session-booked' && bookedSession && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] px-4 py-3">
                        <p className="flex items-center gap-2"><Icon name="calendarPlus" className="h-5 w-5 text-[#006B6B]" /> Need the same session on another day?</p>
                        <Button variant="secondary" size="sm" icon="refresh" href={route('parent.booking.create', { again: bookedSession })}>Book again</Button>
                    </div>
                )}
                {errors.payment && !modal && (
                    <p role="alert" className="flex items-start gap-2 rounded-2xl border-[1.5px] border-[#B42318] bg-red-50 px-4 py-3 text-red-800">
                        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" /> {errors.payment}
                    </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <SummaryTile
                        label="Amount due"
                        value={moneyExact(totalDue)}
                        note={pending.length ? pending.length + ' unpaid ' + (pending.length === 1 ? 'session' : 'sessions') : 'Nothing to pay right now'}
                        tone={Number(totalDue) > 0 ? 'bg-[#FBE7A6]' : 'bg-[#EAF1D1]'}
                    />
                    <SummaryTile label="Paid so far" value={moneyExact(totalPaid)} note="Tips included, refunds left out" tone="bg-[#EAF1D1]" />
                    <div className="flex flex-col justify-between gap-3 rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] px-5 py-4 sm:col-span-2 lg:col-span-1">
                        <div className="flex min-w-0 items-center gap-3">
                            <MethodBadge type={paymentMethod?.type} className="h-12 w-12 text-base" />
                            <div className="min-w-0">
                                <div className="text-sm text-gray-700">Payment method</div>
                                <div className="truncate font-semibold">{paymentMethod ? methodText(paymentMethod) : 'None saved yet'}</div>
                                {paymentMethod?.name && <div className="truncate text-sm text-gray-700">{paymentMethod.name}</div>}
                                {!paymentMethod && onlinePaymentsEnabled && <div className="text-xs text-gray-700">You can still pay online with GCash, Maya or a card.</div>}
                            </div>
                        </div>
                        <Button variant="secondary" size="sm" icon={paymentMethod ? 'edit' : 'plus'} className="self-start" onClick={() => { setTarget(null); setModal('method'); }}>
                            {paymentMethod ? 'Change method' : 'Add a method'}
                        </Button>
                    </div>
                </div>

                {pending.length === 0 ? (
                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-5 sm:px-6">
                        <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#006B6B]"><Icon name="checkCircle" className="h-6 w-6" strokeWidth={2} /></span>
                            <div>
                                <h2 className="font-display text-xl font-bold">You&rsquo;re all paid up</h2>
                                <p className="text-sm text-gray-800">There are no payments waiting right now.</p>
                            </div>
                        </div>
                        <Button variant="soft" icon="calendarPlus" href={route('parent.booking.create')}>Book a session</Button>
                    </section>
                ) : (
                    <UnpaidList
                        payments={pending}
                        multiChild={children.length > 1}
                        cashMethod={cashMethod}
                        payAllLabel={payAllLabel}
                        onTip={(payment) => { setTarget(payment); setModal('tip'); }}
                        onPay={startPay}
                        onPayAll={() => startPay('all')}
                    />
                )}

                <History payments={payments} onReceipt={setReceiptOf} />
            </div>

            {modal === 'tip' && live && <TipModal payment={live} onClose={close} />}
            {(modal === 'method' || payStep === 'method') && (
                <MethodModal
                    current={paymentMethod}
                    onSaved={() => setModal(target ? 'pay' : null)}
                    onCancel={close}
                />
            )}
            {payStep === 'cash' && (
                <CashModal
                    payment={live}
                    ids={target === 'all' ? cashIds : undefined}
                    onClose={close}
                    onSent={close}
                    onChange={() => setModal('method')}
                />
            )}
            {payStep === 'summary' && (
                <SummaryModal
                    payment={live}
                    method={paymentMethod}
                    online={onlinePaymentsEnabled}
                    onClose={close}
                    onChange={() => setModal('method')}
                    onContinue={() => (onlinePaymentsEnabled ? checkoutOnline() : setModal('checkout'))}
                />
            )}
            {modal === 'checkout' && live && paymentMethod && !cashMethod && (
                <CheckoutModal payment={live} method={paymentMethod} busy={busy} error={flowError} onBack={() => setModal('pay')} onPay={payDemo} />
            )}
            {done && !modal && (
                <SuccessModal
                    done={done}
                    payments={payments}
                    onDone={() => setDone(null)}
                    onReceipt={(payment) => { setDone(null); setReceiptOf(payment); }}
                />
            )}

            <Modal show={Boolean(receiptOf?.receipt)} onClose={() => setReceiptOf(null)} maxWidth="2xl">
                {receiptOf?.receipt && (
                    <div className="p-3 sm:p-5">
                        <ReceiptBody receipt={receiptOf.receipt} />
                        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button variant="secondary" onClick={() => setReceiptOf(null)}>Close</Button>
                            <a
                                href={route('parent.receipts.show', receiptOf.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent bg-[#006B6B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#005555]"
                            >
                                <Icon name="download" className="h-4 w-4" strokeWidth={2} /> Print / Save as PDF
                            </a>
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
