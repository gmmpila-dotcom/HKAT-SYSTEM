import { Head, Link } from '@inertiajs/react';
import HkatLogo from '@/Components/HkatLogo';
import Icon from '@/Components/Icon';
import Button from '@/Components/Button';
import { fmtTime, moneyExact, money } from '@/utils/format';
import { teacherName } from '@/utils/teacherName';

export const BRAND = 'Happy Kid Arts and Tutorials';
export const STUDIO_PLACE = 'Imus, Cavite';

const DOT = ' · ';
const LOCATION = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };
const METHOD = { gcash: 'GCash', maya: 'Maya', card: 'Card' };

function longDate(value) {
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function hoursText(hours) {
    return Number(hours) === 1 ? '1 hr' : Number(hours) + ' hrs';
}

function Row({ label, value }) {
    return (
        <div className="flex justify-between gap-4 py-1">
            <dt className="shrink-0 text-gray-600">{label}</dt>
            <dd className="min-w-0 text-right">{value}</dd>
        </div>
    );
}

// The receipt itself. Used by the receipt page and by the pop-up on Billing.
export function ReceiptBody({ receipt: r }) {
    const type = r.session_type === 'class' ? 'Class' : '1-on-1';
    const timed = r.kind === 'academic';
    const service = timed ? r.grade + DOT + r.subject + ' (' + hoursText(r.hours) + ')' : r.subject + DOT + type;
    const tier = timed && r.band_min
        ? 'Grades ' + r.band_min + '–' + r.band_max + DOT + (r.core ? 'special subject' : 'regular subject')
        : r.kind === 'special' ? 'Special Teaching' : timed ? 'Hourly rate' : 'Flat per session';
    const method = r.method_label ? 'Paid with ' + r.method_label : r.method ? 'Paid with ' + (METHOD[r.method] || r.method) : 'Payment recorded by the studio';
    const fee = Number(r.amount) - Number(r.tip || 0);

    return (
        <div className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/30 bg-[#B3DFDF] px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-black bg-[#FBF4DC]">
                        <HkatLogo className="h-9 w-9" />
                    </span>
                    <div className="min-w-0">
                        <div className="font-display text-lg font-bold leading-tight sm:text-xl">{BRAND}</div>
                        <div className="text-sm text-gray-700">{STUDIO_PLACE}</div>
                    </div>
                </div>
                <div className="text-left sm:text-right">
                    <div className="text-xs font-semibold uppercase tracking-wider text-gray-700">Official receipt</div>
                    <div className="font-display text-xl">{r.invoice}</div>
                    <div className="text-sm text-gray-700">Issued {longDate(r.issued)}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 px-5 py-5 sm:px-6 md:grid-cols-2">
                <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#006B6B]">Session</h3>
                    <dl className="mt-1 text-sm sm:text-base">
                        <Row label="Student" value={r.student} />
                        <Row label="Service" value={service} />
                        <Row label="Tutor" value={r.tutor ? teacherName(r.tutor) : '-'} />
                        <Row label="Date" value={longDate(r.date)} />
                        <Row label="Time" value={fmtTime(r.start) + (r.end ? ' – ' + fmtTime(r.end) : '')} />
                        <Row label="Rate tier" value={tier} />
                        <Row label="Location" value={LOCATION[r.location] || r.location} />
                    </dl>
                </div>
                <div className="rounded-2xl border border-black/60 bg-[#EAF1D1] p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#006B6B]">Charges</h3>
                    <dl className="mt-1 text-sm sm:text-base">
                        {timed && r.hourly ? (
                            <>
                                <Row label={r.subject + ' rate'} value={money(r.hourly) + '/hr'} />
                                <Row label={'Duration × ' + hoursText(r.hours)} value={moneyExact(fee)} />
                            </>
                        ) : (
                            <Row label={r.subject + DOT + type} value={moneyExact(fee)} />
                        )}
                        {r.tip > 0 && <Row label="Tip for tutor" value={moneyExact(r.tip)} />}
                    </dl>
                    <div className="mt-3 flex items-baseline justify-between border-t border-black/40 pt-3">
                        <span className="font-semibold">Total paid</span>
                        <span className="font-display text-2xl font-bold">{moneyExact(r.amount)}</span>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-black/20 px-5 py-4 text-sm sm:px-6">
                <span className="inline-flex items-center gap-1 rounded-full border border-black/40 bg-[#BFEBC4] px-3 py-0.5 font-semibold text-[#1D4A22]">
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.5} /> Paid
                </span>
                <span className="min-w-0 break-words text-gray-700">{method}{r.reference ? DOT + 'Ref. ' + r.reference : ''}</span>
            </div>
            <p className="border-t border-black/10 bg-[#FBF4DC] px-5 py-2 text-center text-xs text-gray-700 sm:px-6">
                {BRAND}{DOT}{STUDIO_PLACE}{DOT}This receipt is valid without a signature.
            </p>
        </div>
    );
}

// The standalone receipt page (/parent/receipts/{payment}). Billing opens the
// same receipt in a pop-up; this page is for links and printing.
export default function Receipt({ receipt }) {
    return (
        <div className="min-h-screen bg-[#FBF4DC] px-4 py-6 sm:px-6 sm:py-10">
            <Head title={'Receipt ' + receipt.invoice} />
            <div className="mx-auto max-w-3xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Link href={route('parent.billing.index')} className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-[#006B6B] hover:underline">
                        <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} /> Back to Billing
                    </Link>
                    <Button variant="secondary" size="sm" icon="download" onClick={() => window.print()}>Print / Save as PDF</Button>
                </div>
                <ReceiptBody receipt={receipt} />
            </div>
        </div>
    );
}
