import { useEffect, useRef, useState } from 'react';

// HKAT-styled date and time pickers for Book a session.
// The browser's own date and time popups can't be restyled, so these
// open a small panel under the field instead.

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const TEAL = '#006B6B';
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);

export function fmtTime(value) {
    if (!value) return '';
    const [h, m] = String(value).split(':').map(Number);
    const hour = h % 12 === 0 ? 12 : h % 12;
    return hour + ':' + pad(m) + ' ' + (h >= 12 ? 'PM' : 'AM');
}

function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

// Closes the panel on Escape or a click outside the field.
function useDismiss(open, setOpen, ref) {
    useEffect(() => {
        if (!open) return undefined;
        const onDown = (event) => {
            if (ref.current && !ref.current.contains(event.target)) setOpen(false);
        };
        const onKey = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);
}

function CheckIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={TEAL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" />
        </svg>
    );
}

function FieldButton({ id, filled, highlight, open, onClick, label, placeholder, icon }) {
    const look = filled
        ? 'border-black bg-[#EAF1D1]'
        : highlight
            ? 'border-[#006B6B] bg-white ring-4 ring-[#006B6B]/25'
            : 'border-black bg-white';

    return (
        <button
            id={id}
            type="button"
            onClick={onClick}
            aria-haspopup="dialog"
            aria-expanded={open ? 'true' : 'false'}
            className={'mt-1 flex w-full items-center justify-between rounded-2xl border-[1.5px] px-4 py-3 text-left text-base focus:outline-none focus-visible:ring-4 focus-visible:ring-[#006B6B]/30 ' + look}
        >
            <span className={filled ? '' : 'text-gray-600'}>{filled ? label : placeholder}</span>
            {filled ? <CheckIcon /> : icon}
        </button>
    );
}

export function DatePickerField({ id, value, min, onChange, highlight = false }) {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);
    const [minY, minM] = min.split('-').map(Number);
    const start = value ? value.split('-').map(Number) : [minY, minM];
    const [view, setView] = useState({ y: start[0], m: start[1] - 1 });
    useDismiss(open, setOpen, ref);

    const first = new Date(view.y, view.m, 1).getDay();
    const days = new Date(view.y, view.m + 1, 0).getDate();
    const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    const atFirstMonth = view.y < minY || (view.y === minY && view.m <= minM - 1);
    const month = new Date(view.y, view.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const move = (step) => {
        const next = new Date(view.y, view.m + step, 1);
        setView({ y: next.getFullYear(), m: next.getMonth() });
    };

    return (
        <div ref={ref}>
            <FieldButton
                id={id}
                filled={Boolean(value)}
                highlight={highlight}
                open={open}
                onClick={() => setOpen(!open)}
                label={value ? longDate(value) : ''}
                placeholder="Pick a date"
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>}
            />

            {open && (
                <div role="dialog" aria-label="Choose a date" className="mt-2 max-w-sm rounded-2xl border border-[#8FB27A] bg-white p-3">
                    <div className="flex items-center justify-between pb-2">
                        <button type="button" onClick={() => move(-1)} disabled={atFirstMonth} aria-label="Previous month" className="rounded-full p-1.5 text-[#006B6B] hover:bg-[#EAF1D1] disabled:cursor-not-allowed disabled:opacity-30">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
                        </button>
                        <span className="text-lg" style={FONT_HEAD}>{month}</span>
                        <button type="button" onClick={() => move(1)} aria-label="Next month" className="rounded-full p-1.5 text-[#006B6B] hover:bg-[#EAF1D1]">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        </button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-sm">
                        {WEEKDAYS.map((day) => <span key={day} className="py-1 text-gray-600">{day}</span>)}
                        {cells.map((day, index) => {
                            if (day === null) return <span key={'blank' + index} />;
                            const iso = isoOf(view.y, view.m, day);
                            const past = iso < min;
                            const picked = iso === value;
                            const today = iso === min;
                            const look = picked
                                ? 'bg-[#006B6B] font-semibold text-white'
                                : past
                                    ? 'cursor-not-allowed text-gray-300'
                                    : today
                                        ? 'font-semibold text-[#006B6B] underline hover:bg-[#EAF1D1]'
                                        : 'hover:bg-[#EAF1D1]';
                            return (
                                <button
                                    key={iso}
                                    type="button"
                                    disabled={past}
                                    aria-label={longDate(iso)}
                                    aria-pressed={picked ? 'true' : 'false'}
                                    onClick={() => { onChange(iso); setOpen(false); }}
                                    className={'mx-auto flex h-9 w-9 items-center justify-center rounded-full ' + look}
                                >
                                    {day}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

const GROUPS = [
    { label: 'Morning', test: (h) => h < 12 },
    { label: 'Afternoon', test: (h) => h >= 12 && h < 17 },
    { label: 'Evening', test: (h) => h >= 17 },
];

export function TimePickerField({ id, value, choices, hours, onChange }) {
    const ref = useRef(null);
    const listRef = useRef(null);
    const [open, setOpen] = useState(false);
    useDismiss(open, setOpen, ref);

    // Open with the picked time in view.
    useEffect(() => {
        if (!open || !listRef.current) return;
        const picked = listRef.current.querySelector('[aria-pressed="true"]');
        if (picked) listRef.current.scrollTop = picked.offsetTop - listRef.current.clientHeight / 2 + picked.clientHeight / 2;
    }, [open]);

    const endOf = (time) => {
        const total = Number(time.slice(0, 2)) * 60 + Math.round(hours * 60);
        return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
    };

    return (
        <div ref={ref}>
            <FieldButton
                id={id}
                filled={Boolean(value)}
                open={open}
                onClick={() => setOpen(!open)}
                label={fmtTime(value)}
                placeholder="Pick a time"
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>}
            />

            {open && (
                <div ref={listRef} role="dialog" aria-label="Choose a start time" className="relative mt-2 max-h-[292px] max-w-sm overflow-y-auto rounded-2xl border border-[#8FB27A] bg-white pb-1">
                    {GROUPS.map((group) => {
                        const times = choices.filter((time) => group.test(Number(time.slice(0, 2))));
                        if (times.length === 0) return null;
                        return (
                            <div key={group.label}>
                                <p className="sticky top-0 z-10 bg-white px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-[#006B6B]">{group.label}</p>
                                {times.map((time) => {
                                    const picked = time === value;
                                    return (
                                        <button
                                            key={time}
                                            type="button"
                                            aria-pressed={picked ? 'true' : 'false'}
                                            onClick={() => { onChange(time); setOpen(false); }}
                                            className={'flex w-full items-center justify-between px-4 py-2 text-left ' + (picked ? 'bg-[#006B6B] font-semibold text-white' : 'hover:bg-[#EAF1D1]')}
                                        >
                                            <span>{fmtTime(time)}</span>
                                            <span className={'text-xs ' + (picked ? 'text-white' : 'text-gray-600')}>ends {fmtTime(endOf(time))}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
