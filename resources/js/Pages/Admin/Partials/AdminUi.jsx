// Small building blocks shared by the admin pages, so every page uses the
// same title, card, badge, table header and search box.
import Icon from '@/Components/Icon';
import { PAYMENT_STATUS_LABEL } from '@/utils/format';
import { useEffect, useRef, useState } from 'react';

/** Outer padding for every admin page body. */
export const PAGE = 'space-y-5 px-4 pb-12 pt-4 sm:px-6 sm:pt-6 lg:px-8';

/** One table header look: cream-green band, small caps-style labels. */
export const THEAD = 'bg-[#EAF1D1] text-left text-xs font-semibold uppercase tracking-wide text-gray-700';
export const TH = 'px-4 py-3 font-semibold';

/** Same input look for every admin form. */
export const INPUT = 'block w-full rounded-xl border-[1.5px] border-black bg-white px-3 py-2.5 text-base focus:border-[#006B6B] focus:ring-[#006B6B]';
export const LABEL = 'block text-sm font-semibold text-gray-800';

export const LOCATION_LABEL = { onsite: 'On-site', home: 'Home based', online: 'Online class', online_1on1: 'Online 1-on-1' };
export const typeLabel = (type) => (type === 'class' ? 'Class' : '1-on-1');

export function PageHeader({ title, subtitle, children }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
                <h1 className="font-display text-2xl font-bold text-gray-900">{title}</h1>
                {subtitle && <p className="text-sm text-gray-700 sm:text-base">{subtitle}</p>}
            </div>
            {children && <div className="flex flex-wrap items-center gap-2 print:hidden">{children}</div>}
        </div>
    );
}

export function Card({ title, subtitle, action, tint = 'bg-[#EAF1D1]', className = '', bodyClass = 'px-4 py-4 sm:px-6 sm:py-5', id, children }) {
    return (
        <section id={id} className={'overflow-hidden rounded-3xl border-[1.5px] border-black bg-white ' + className}>
            {(title || action) && (
                <div className={'flex flex-wrap items-center justify-between gap-3 border-b-[1.5px] border-black px-4 py-3 sm:px-6 sm:py-4 ' + tint}>
                    <div className="min-w-0">
                        {title && <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>}
                        {subtitle && <p className="text-sm text-gray-700">{subtitle}</p>}
                    </div>
                    {action}
                </div>
            )}
            <div className={bodyClass}>{children}</div>
        </section>
    );
}

// One label and color per status, everywhere in the admin area.
const SESSION_BADGE = {
    pending: ['Pending', 'bg-[#FBE7A6] text-[#5C4400]', 'bg-[#C99A00]'],
    confirmed: ['Confirmed', 'bg-[#B3DFDF] text-[#064E50]', 'bg-[#006B6B]'],
    completed: ['Completed', 'bg-[#DCEBCF] text-[#2F4A22]', 'bg-[#5E8A47]'],
    cancelled: ['Cancelled', 'bg-[#F2D4D4] text-[#7A1F1F]', 'bg-[#B42318]'],
};
const PAYMENT_BADGE = {
    pending: ['bg-white text-gray-800', 'bg-gray-500'],
    paid: ['bg-[#DCEBCF] text-[#2F4A22]', 'bg-[#5E8A47]'],
    refunded: ['bg-gray-100 text-gray-700', 'bg-gray-500'],
    failed: ['bg-[#F2D4D4] text-[#7A1F1F]', 'bg-[#B42318]'],
};

const BADGE = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-black/25 px-2.5 py-0.5 text-xs font-semibold';

export function SessionBadge({ status }) {
    const [label, colors, dot] = SESSION_BADGE[status] || [status, 'bg-white text-gray-800', 'bg-gray-500'];
    return <span className={BADGE + ' ' + colors}><span className={'h-1.5 w-1.5 rounded-full ' + dot} aria-hidden="true" />{label}</span>;
}

/** A refunded payment keeps status "paid" with a refund date, so pass refunded too. */
export function PaymentBadge({ status, refunded = false }) {
    if (!status) return <span className="text-xs text-gray-500">No payment</span>;
    const key = refunded ? 'refunded' : status;
    const [colors, dot] = PAYMENT_BADGE[key] || PAYMENT_BADGE.pending;
    return <span className={BADGE + ' ' + colors}><span className={'h-1.5 w-1.5 rounded-full ' + dot} aria-hidden="true" />{PAYMENT_STATUS_LABEL[key] || key}</span>;
}

export function SearchInput({ value, onChange, placeholder = 'Search', label, className = 'w-full sm:max-w-sm' }) {
    return (
        <div className={'relative ' + className}>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
            <input
                type="text"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={label || placeholder}
                className="w-full rounded-full border-[1.5px] border-black bg-white py-2.5 pl-11 pr-11 text-base focus:border-[#006B6B] focus:ring-[#006B6B]"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"
                >
                    <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
                </button>
            )}
        </div>
    );
}

/** Pill-shaped toggle group (filters, week/month switches). */
export function Segmented({ options, value, onChange, label }) {
    return (
        <div role="group" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border-[1.5px] border-black bg-white p-1">
            {options.map(([key, text]) => (
                <button
                    key={key}
                    type="button"
                    aria-pressed={value === key}
                    onClick={() => onChange(key)}
                    className={'min-h-[34px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-sm font-semibold transition-colors ' + (value === key ? 'bg-[#B3DFDF] text-gray-900' : 'text-gray-700 hover:bg-gray-100')}
                >
                    {text}
                </button>
            ))}
        </div>
    );
}

export function EmptyState({ icon = 'info', title, children }) {
    return (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF1D1] text-[#006B6B]">
                <Icon name={icon} className="h-6 w-6" />
            </span>
            {title && <p className="font-semibold text-gray-900">{title}</p>}
            {children && <p className="max-w-md text-sm text-gray-600">{children}</p>}
        </div>
    );
}

export function InlineError({ message, className = '' }) {
    if (!message) return null;
    return (
        <p role="alert" className={'flex items-start gap-2 rounded-xl border border-[#B42318]/40 bg-red-50 px-3 py-2 text-sm text-[#7A1F1F] ' + className}>
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>{message}</span>
        </p>
    );
}

/** Header strip for a pop-up, matching the confirm dialog. */
export function ModalHeader({ title, subtitle, onClose, tint = 'bg-[#B3DFDF]' }) {
    return (
        <div className={'flex items-start justify-between gap-4 border-b border-black/20 px-5 py-4 sm:px-6 ' + tint}>
            <div className="min-w-0">
                <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>
                {subtitle && <p className="break-words text-sm text-gray-800">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 shrink-0 rounded-full p-2 hover:bg-white/60">
                <Icon name="close" className="h-5 w-5" strokeWidth={2.2} />
            </button>
        </div>
    );
}

export function ModalFooter({ children, className = '' }) {
    return <div className={'flex flex-wrap items-center justify-end gap-2 border-t border-black/15 px-5 py-4 sm:px-6 ' + className}>{children}</div>;
}

/** Label / value rows for detail pop-ups. */
export function DetailList({ rows }) {
    return (
        <dl className="divide-y divide-black/10 rounded-2xl border border-black/20 bg-[#F7FAF0] px-4 text-sm">
            {rows.filter(Boolean).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                    <dt className="shrink-0 text-gray-600">{label}</dt>
                    <dd className="min-w-0 break-words text-right font-semibold text-gray-900">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** Width of an element, so SVG charts can draw at real size (text stays readable on phones). */
export function useWidth() {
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

/** Simple client-side pager for long lists. */
export function usePager(items, size = 20) {
    const [page, setPage] = useState(0);
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(page, pages - 1);
    return {
        rows: items.slice(current * size, current * size + size),
        page: current,
        pages,
        setPage,
        from: items.length === 0 ? 0 : current * size + 1,
        to: Math.min(items.length, current * size + size),
        total: items.length,
    };
}

export function Pager({ pager, noun = 'records' }) {
    if (pager.total === 0) return null;
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/15 px-4 py-3 text-sm text-gray-700 sm:px-6">
            <span>Showing {pager.from}&ndash;{pager.to} of {pager.total} {noun}</span>
            {pager.pages > 1 && (
                <div className="flex items-center gap-2">
                    <button type="button" disabled={pager.page === 0} onClick={() => pager.setPage(pager.page - 1)} aria-label="Previous page"
                        className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-black bg-white hover:bg-gray-50 disabled:opacity-40">
                        <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} />
                    </button>
                    <span>Page {pager.page + 1} of {pager.pages}</span>
                    <button type="button" disabled={pager.page >= pager.pages - 1} onClick={() => pager.setPage(pager.page + 1)} aria-label="Next page"
                        className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-black bg-white hover:bg-gray-50 disabled:opacity-40">
                        <Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                    </button>
                </div>
            )}
        </div>
    );
}

/** First message from an Inertia error bag. */
export function firstError(errors, fallback = 'Something went wrong. Please try again.') {
    return Object.values(errors || {})[0] || fallback;
}

// The layout's toast already shows these keys, so inline messages skip them.
const TOAST_KEYS = ['session', 'payment', 'database'];

/** First error the toast does not already show (null when the toast covers it). */
export function inlineError(errors) {
    const entry = Object.entries(errors || {}).find(([key]) => !TOAST_KEYS.includes(key));
    return entry ? entry[1] : null;
}
