// Shared display formatters. Use these instead of page-local copies so the
// same amount or time reads the same on every page.

const PESO = '₱';

/** ₱1,200 for whole pesos, ₱512.50 otherwise. */
export function money(value) {
    const number = Number(value || 0);
    return PESO + number.toLocaleString('en-PH', {
        minimumFractionDigits: Number.isInteger(number) ? 0 : 2,
        maximumFractionDigits: 2,
    });
}

/** Always two decimals (₱1,200.00), for receipts, payroll and invoices. */
export function moneyExact(value) {
    return PESO + Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "14:30" or "14:30:00" -> "2:30 PM". */
export function fmtTime(value) {
    if (!value) return '';
    const [h, m = 0] = String(value).split(':').map(Number);
    const hour = h % 12 === 0 ? 12 : h % 12;
    return hour + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM');
}

/** "9:00 AM – 10:30 AM" */
export function fmtTimeRange(start, end) {
    if (!start) return '';
    return end ? `${fmtTime(start)} – ${fmtTime(end)}` : fmtTime(start);
}

/** ISO timestamp -> "Dec 5, 2026, 3:04 PM" in Manila time. */
export function fmtDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

/** "Maria Clara Santos" -> "MS" */
export function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Same words for a payment status everywhere. */
export const PAYMENT_STATUS_LABEL = {
    pending: 'Unpaid',
    paid: 'Paid',
    refunded: 'Refunded',
    failed: 'Failed',
};

export { formatDate } from './formatDate';
