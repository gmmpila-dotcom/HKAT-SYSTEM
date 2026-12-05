import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { confirmAction } from '@/Components/ConfirmDialog';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' \u00B7 ';
const DAYS = [['sun', 'SUN'], ['mon', 'MON'], ['tue', 'TUE'], ['wed', 'WED'], ['thu', 'THU'], ['fri', 'FRI'], ['sat', 'SAT']];
const FIELD = 'block w-full rounded-2xl border border-black bg-white px-3 py-2 focus:border-black focus:ring-0';

function fmtTime(value) {
    const [h, m] = String(value).split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return hour + ':' + String(m).padStart(2, '0') + ' ' + suffix;
}

function initials(name) {
    return (name || '?').split(' ').map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase();
}

function Stars({ value, size = 'text-xl' }) {
    const filled = Math.max(0, Math.min(5, Math.round(value)));
    return (
        <span className={size + ' leading-none'} aria-hidden="true">
            <span className="text-[#F5B800]">{'\u2605'.repeat(filled)}</span>
            <span className="text-gray-300">{'\u2605'.repeat(5 - filled)}</span>
        </span>
    );
}

function saveProfile(profile, changes, options = {}) {
    router.patch(
        route('tutor.profile.update'),
        {
            bio: profile.bio || '',
            years_experience: profile.years_experience || '',
            specializations: profile.specializations || [],
            ...changes,
        },
        { preserveScroll: true, ...options },
    );
}

function Panel({ title, action, children, id }) {
    return (
        <section id={id} data-focus={id} className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-black bg-[#B3DFDF] px-6 py-4">
                <h3 className="text-2xl" style={FONT_HEAD}>{title}</h3>
                {action}
            </div>
            {children}
        </section>
    );
}

function SmallButton({ children, ...props }) {
    return (
        <button type="button" className="rounded-xl border-[1.5px] border-black bg-white px-4 py-1 hover:opacity-80 disabled:opacity-50" {...props}>
            {children}
        </button>
    );
}

function HeaderCard({ profile, rating }) {
    const [adding, setAdding] = useState(false);
    const [value, setValue] = useState('');
    const specs = profile.specializations || [];

    const add = (event) => {
        event.preventDefault();
        const clean = value.trim();
        if (!clean || specs.includes(clean)) return;
        saveProfile(profile, { specializations: [...specs, clean] }, {
            onSuccess: () => {
                setValue('');
                setAdding(false);
            },
        });
    };

    const remove = (item) => saveProfile(profile, { specializations: specs.filter((s) => s !== item) });

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white shadow-md">
            <div className="h-24 bg-[#EAF1D1]" />
            <div className="px-6 pb-6">
                <div className="-mt-14 flex flex-wrap items-end gap-5">
                    {profile.photo ? (
                        <img src={profile.photo} alt={profile.name} className="h-36 w-36 rounded-xl border-2 border-black object-cover" />
                    ) : (
                        <div className="flex h-36 w-36 items-center justify-center rounded-xl border-2 border-black bg-[#006B6B] text-4xl font-bold text-white">
                            {initials(profile.name)}
                        </div>
                    )}
                    <div className="min-w-0 flex-1 pb-1">
                        <h2 className="text-3xl font-bold" style={FONT_HEAD}>{profile.name}</h2>
                        {profile.credential && <p className="text-lg text-gray-700">{profile.credential}</p>}
                    </div>
                    <div className="flex items-center gap-2 pb-2">
                        {rating.average ? (
                            <>
                                <Stars value={rating.average} />
                                <span>{rating.average} ({rating.count})</span>
                            </>
                        ) : (
                            <span className="text-gray-600">No reviews yet</span>
                        )}
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                    {specs.map((item) => (
                        <span key={item} className="inline-flex items-center gap-2 rounded-full bg-[#B3DFDF] px-4 py-1 text-lg">
                            {item}
                            <button type="button" onClick={() => remove(item)} aria-label={'Remove ' + item} className="text-gray-600 hover:text-black">&times;</button>
                        </span>
                    ))}
                    {adding ? (
                        <form onSubmit={add} className="flex items-center gap-2">
                            <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. Face Painting" className="rounded-full border border-black px-4 py-1 focus:border-black focus:ring-0" />
                            <button type="submit" className="rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-4 py-1">Add</button>
                            <button type="button" onClick={() => setAdding(false)} className="underline">Cancel</button>
                        </form>
                    ) : (
                        <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-dashed border-black px-4 py-1 text-lg hover:bg-gray-50">
                            + Add specialization
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}

function AboutCard({ profile }) {
    const [editing, setEditing] = useState(false);
    const [bio, setBio] = useState(profile.bio || '');
    const [years, setYears] = useState(profile.years_experience || '');
    const [busy, setBusy] = useState(false);

    const save = () => {
        setBusy(true);
        saveProfile(profile, { bio, years_experience: years }, {
            onSuccess: () => setEditing(false),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Panel
            title="About"
            action={
                editing
                    ? <SmallButton onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</SmallButton>
                    : <SmallButton onClick={() => setEditing(true)}>Edit bio</SmallButton>
            }
        >
            <div className="p-6">
                {editing ? (
                    <div className="space-y-3">
                        <textarea value={bio} onChange={(e) => setBio(e.target.value)} className={FIELD + ' min-h-[140px]'} />
                        <label className="block">Years of experience
                            <input value={years} onChange={(e) => setYears(e.target.value)} className={FIELD + ' mt-1'} />
                        </label>
                    </div>
                ) : (
                    <>
                        <p className="whitespace-pre-line text-lg">{profile.bio || 'Add a short bio so parents can get to know you.'}</p>
                        {profile.years_experience && <p className="mt-2 text-gray-600">{profile.years_experience} years of experience</p>}
                    </>
                )}
            </div>
        </Panel>
    );
}

// Availability is saved as whole hours per day ("07:00", "08:00", ...).
// On screen it's shown and edited as ranges: 7:00 AM – 2:00 PM, 5:00 PM – 9:00 PM.
const FIRST_HOUR = 7;
const LAST_END = 21; // the last hour slot is 8:00 PM, so a range can end at 9:00 PM

function hourLabel(h) {
    return fmtTime(String(h).padStart(2, '0') + ':00');
}

function toRanges(times) {
    const hours = [...new Set((times || []).map((t) => Number(String(t).slice(0, 2))))].sort((a, b) => a - b);
    const ranges = [];
    hours.forEach((h) => {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h) last[1] = h + 1;
        else ranges.push([h, h + 1]);
    });
    return ranges;
}

function toTimes(ranges) {
    const hours = new Set();
    ranges.forEach(([from, to]) => {
        for (let h = from; h < to; h += 1) hours.add(h);
    });
    return [...hours].sort((a, b) => a - b).map((h) => String(h).padStart(2, '0') + ':00');
}

function rangesText(times) {
    const ranges = toRanges(times);
    if (ranges.length === 0) return null;
    return ranges.map(([from, to]) => (to - from === 1 ? hourLabel(from) + ' (1 hr)' : hourLabel(from) + ' – ' + hourLabel(to))).join(', ');
}

function Switch({ on, onChange, label }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on ? 'true' : 'false'}
            aria-label={label}
            onClick={() => onChange(!on)}
            className={'relative h-6 w-11 shrink-0 rounded-full border border-black transition ' + (on ? 'bg-[#006B6B]' : 'bg-gray-200')}
        >
            <span className={'absolute top-0.5 h-4 w-4 rounded-full border border-black bg-white transition-all ' + (on ? 'left-[1.35rem]' : 'left-0.5')} />
        </button>
    );
}

function HourSelect({ value, from, to, onChange, label }) {
    const options = [];
    for (let h = from; h <= to; h += 1) options.push(h);
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="rounded-xl border border-black py-1 pl-2 pr-7 text-sm focus:border-[#006B6B] focus:ring-[#006B6B]"
        >
            {options.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
        </select>
    );
}

function AvailabilityCard({ profile }) {
    const [editing, setEditing] = useState(false);
    const [days, setDays] = useState({});
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [failed, setFailed] = useState('');

    const begin = () => {
        const next = {};
        DAYS.forEach(([key]) => { next[key] = toRanges(profile.availability[key]); });
        setDays(next);
        setFailed('');
        setEditing(true);
    };

    const setDay = (key, ranges) => setDays({ ...days, [key]: ranges });
    const setRange = (key, index, part, hour) => {
        const ranges = days[key].map((r) => [...r]);
        ranges[index][part] = hour;
        if (ranges[index][1] <= ranges[index][0]) {
            if (part === 0) ranges[index][1] = Math.min(hour + 1, LAST_END);
            else ranges[index][0] = Math.max(hour - 1, FIRST_HOUR);
        }
        setDay(key, ranges);
    };
    const addRange = (key) => {
        const ranges = days[key];
        const lastEnd = ranges.length ? ranges[ranges.length - 1][1] : 8;
        const from = Math.min(lastEnd + 1, LAST_END - 1);
        setDay(key, [...ranges, [from, Math.min(from + 2, LAST_END)]]);
    };
    const copyToAll = (key) => {
        const next = {};
        DAYS.forEach(([k]) => { next[k] = days[key].map((r) => [...r]); });
        setDays(next);
    };

    const save = () => {
        const availability = {};
        DAYS.forEach(([key]) => { availability[key] = toTimes(days[key] || []); });
        setBusy(true);
        router.patch(route('tutor.availability.update'), { availability }, {
            preserveScroll: true,
            onSuccess: () => { setEditing(false); setFailed(''); setNotice('Saved ✓'); setTimeout(() => setNotice(''), 4000); },
            onError: (errs) => { setNotice(''); setFailed(Object.values(errs)[0] || 'Could not save. Please try again.'); },
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Panel
            id="availability"
            title="Availability"
            action={
                editing ? (
                    <span className="flex gap-2">
                        <SmallButton onClick={() => setEditing(false)} disabled={busy}>Cancel</SmallButton>
                        <SmallButton onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save'}</SmallButton>
                    </span>
                ) : (
                    <SmallButton onClick={begin}>Edit</SmallButton>
                )
            }
        >
            {notice && <p className="bg-[#BFEBC4] px-6 py-2 text-green-900">{notice}</p>}
            {failed && <p className="bg-red-100 px-6 py-2 text-red-800">{failed}</p>}

            {!editing ? (
                <div className="bg-[#EAF1D1]">
                    {DAYS.map(([key, label]) => {
                        const text = rangesText(profile.availability[key]);
                        return (
                            <div key={key} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 border-b border-black/20 px-6 py-3 last:border-b-0">
                                <span className="font-bold">{label}</span>
                                <span className={text ? '' : 'text-gray-600'}>{text || 'Not available'}</span>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div>
                    {DAYS.map(([key, label]) => {
                        const ranges = days[key] || [];
                        const on = ranges.length > 0;
                        return (
                            <div key={key} className="border-b border-black/15 px-6 py-3 last:border-b-0">
                                <div className="flex items-center gap-3">
                                    <span className="w-10 font-bold">{label}</span>
                                    <Switch on={on} label={label + ' available'} onChange={(value) => setDay(key, value ? [[8, 17]] : [])} />
                                    {!on && <span className="text-gray-600">Not available</span>}
                                    {on && (
                                        <button type="button" onClick={() => copyToAll(key)} className="ml-auto text-sm text-[#006B6B] underline">
                                            Copy to all days
                                        </button>
                                    )}
                                </div>
                                {on && (
                                    <div className="mt-2 space-y-2 pl-[3.25rem]">
                                        {ranges.map(([from, to], index) => (
                                            <div key={index} className="flex flex-wrap items-center gap-2">
                                                <HourSelect label={label + ' from'} value={from} from={FIRST_HOUR} to={LAST_END - 1} onChange={(h) => setRange(key, index, 0, h)} />
                                                <span className="text-sm">to</span>
                                                <HourSelect label={label + ' to'} value={to} from={FIRST_HOUR + 1} to={LAST_END} onChange={(h) => setRange(key, index, 1, h)} />
                                                <button
                                                    type="button"
                                                    onClick={() => setDay(key, ranges.filter((_, i) => i !== index))}
                                                    aria-label={'Remove ' + label + ' ' + hourLabel(from) + ' to ' + hourLabel(to)}
                                                    className="flex h-7 w-7 items-center justify-center rounded-full text-lg text-gray-700 hover:bg-gray-100"
                                                >
                                                    &times;
                                                </button>
                                            </div>
                                        ))}
                                        {ranges[ranges.length - 1][1] < LAST_END && (
                                            <button type="button" onClick={() => addRange(key)} className="text-sm text-[#006B6B] underline">+ Add range</button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
            <p className="border-t border-black/30 px-6 py-3 text-sm text-gray-600">
                The studio uses this when assigning sessions. Parents can book you during these hours.
            </p>
        </Panel>
    );
}

function PortfolioCard({ profile }) {
    const [open, setOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({ image: null, title: '', tag: '' });
    const items = profile.portfolio || [];

    const submit = (event) => {
        event.preventDefault();
        post(route('tutor.portfolio.store'), {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    const remove = async (index) => {
        const yes = await confirmAction({
            title: 'Remove this image?',
            message: 'It will be removed from your portfolio. Parents won\u2019t see it anymore.',
            confirmLabel: 'Yes, remove image',
            danger: true,
        });
        if (yes) router.delete(route('tutor.portfolio.destroy', { index }), { preserveScroll: true });
    };

    return (
        <Panel title="Portfolio" action={<SmallButton onClick={() => setOpen((v) => !v)}>{open ? 'Cancel' : 'Upload images'}</SmallButton>}>
            {open && (
                <form onSubmit={submit} className="space-y-3 border-b border-black/40 bg-[#EAF1D1] p-6">
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setData('image', e.target.files[0] || null)} />
                    {errors.image && <p className="text-sm text-red-700">{errors.image}</p>}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <input value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="Title (optional)" className={FIELD} />
                        <input value={data.tag} onChange={(e) => setData('tag', e.target.value)} placeholder="Tag, e.g. Mural" className={FIELD} />
                    </div>
                    <button type="submit" disabled={processing || !data.image} className="rounded-xl border-[1.5px] border-black bg-[#B3DFDF] px-5 py-2 hover:opacity-80 disabled:opacity-50">
                        {processing ? 'Uploading...' : 'Upload'}
                    </button>
                </form>
            )}
            <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.length === 0 && <p className="text-gray-600 sm:col-span-2 lg:col-span-3">No portfolio images yet. Upload photos of your students&rsquo; work.</p>}
                {items.map((item, index) => (
                    <figure key={item.path + index} className="overflow-hidden rounded-xl border border-black bg-white">
                        <img src={item.path} alt={item.title || 'Portfolio image'} className="h-32 w-full object-cover" />
                        <figcaption className="flex items-start justify-between gap-2 p-2 text-sm">
                            <span>
                                <span className="block font-semibold">{item.title || 'Untitled'}</span>
                                <span className="block text-xs text-gray-600">{item.tag}</span>
                            </span>
                            <button type="button" onClick={() => remove(index)} aria-label="Remove image" className="text-gray-600 hover:text-red-700">&times;</button>
                        </figcaption>
                    </figure>
                ))}
            </div>
        </Panel>
    );
}

const CREDENTIAL_TYPES = [
    ['certification', 'Certification'],
    ['experience', 'Experience'],
    ['education', 'Education'],
    ['award', 'Award'],
];

function CredentialIcon({ type }) {
    const tint = { certification: 'bg-[#EAF1D1]', experience: 'bg-[#B3DFDF]', education: 'bg-[#E3EEF9]', award: 'bg-[#FDE08A]' }[type] || 'bg-[#B3DFDF]';
    const label = (CREDENTIAL_TYPES.find(([key]) => key === type) || [null, 'Item'])[1];
    const paths = {
        certification: <><circle cx="12" cy="9" r="5" /><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5" /></>,
        experience: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18" /></>,
        education: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></>,
        award: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>,
    };
    return (
        <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#006B6B] ' + tint}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label}>
                {paths[type] || paths.experience}
            </svg>
        </span>
    );
}

function CredentialForm({ item, onClose }) {
    const { data, setData, post, patch, processing, errors } = useForm({
        type: item?.type || 'certification',
        title: item?.title || '',
        organization: item?.organization || '',
        period: item?.period || '',
        details: item?.details || '',
    });

    const submit = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        if (item) patch(route('tutor.credentials.update', item.id), options);
        else post(route('tutor.credentials.store'), options);
    };

    const input = 'mt-1 block w-full rounded-xl border border-black px-3 py-2 focus:border-[#006B6B] focus:ring-[#006B6B]';

    return (
        <form onSubmit={submit} className="m-4 space-y-3 rounded-2xl border-2 border-[#006B6B] bg-[#F4F8EC] p-4">
            <div className="font-bold">{item ? 'Editing: ' + item.title : 'Add a certification or experience'}</div>
            <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <label className="block text-sm">Type
                    <select className={input} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                        {CREDENTIAL_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
                <label className="block text-sm">Title
                    <input className={input} value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="Certificate, job, school or award" />
                    {errors.title && <span className="text-red-700">{errors.title}</span>}
                </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <label className="block text-sm">Organization <span className="text-gray-600">(optional)</span>
                    <input className={input} value={data.organization} onChange={(e) => setData('organization', e.target.value)} placeholder="School, company or event" />
                    {errors.organization && <span className="text-red-700">{errors.organization}</span>}
                </label>
                <label className="block text-sm">Years <span className="text-gray-600">(optional)</span>
                    <input className={input} value={data.period} maxLength={60} onChange={(e) => setData('period', e.target.value)} placeholder="2021 – Present" />
                    {errors.period && <span className="text-red-700">{errors.period}</span>}
                </label>
            </div>
            <label className="block text-sm">Details <span className="text-gray-600">(optional)</span>
                <textarea rows={2} maxLength={1000} className={input} value={data.details} onChange={(e) => setData('details', e.target.value)} />
            </label>
            {errors.type && <p className="text-sm text-red-700">{errors.type}</p>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onClose} className="rounded-full border border-black bg-white px-4 py-1.5">Cancel</button>
                <button type="submit" disabled={processing} className="rounded-full border border-[#006B6B] bg-[#006B6B] px-5 py-1.5 font-semibold text-white disabled:opacity-60">
                    {processing ? 'Saving...' : 'Save'}
                </button>
            </div>
        </form>
    );
}

function CredentialRow({ item, onEdit }) {
    const [confirming, setConfirming] = useState(false);
    const kind = (CREDENTIAL_TYPES.find(([key]) => key === item.type) || [null, ''])[1];
    const sub = [kind, item.organization, item.period].filter(Boolean).join(DOT);

    return (
        <div className="flex items-start gap-4 border-b border-black/15 px-6 py-4 last:border-b-0">
            <CredentialIcon type={item.type} />
            <div className="min-w-0 flex-1">
                <div className="text-lg font-semibold">{item.title}</div>
                <div className="text-sm text-gray-700">{sub}</div>
                {item.details && <div className="mt-1 text-sm text-gray-700">{item.details}</div>}
            </div>
            {confirming ? (
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-sm">
                    <span>Remove this?</span>
                    <button
                        type="button"
                        onClick={() => router.delete(route('tutor.credentials.destroy', item.id), { preserveScroll: true })}
                        className="rounded-full border border-red-700 bg-red-700 px-3 py-1 text-white hover:bg-red-800"
                    >
                        Yes, remove
                    </button>
                    <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-black bg-white px-3 py-1">Keep</button>
                </span>
            ) : (
                <span className="flex shrink-0 gap-2">
                    <button type="button" onClick={onEdit} className="rounded-full border border-black bg-white px-3 py-1 text-sm hover:bg-gray-50">Edit</button>
                    <button type="button" onClick={() => setConfirming(true)} className="rounded-full border border-red-700 bg-white px-3 py-1 text-sm text-red-700 hover:bg-red-50">Remove</button>
                </span>
            )}
        </div>
    );
}

function CredentialsCard({ items = [] }) {
    const [editing, setEditing] = useState(null); // null, 'new', or an item id

    return (
        <Panel
            title="Certifications & Experiences"
            action={editing !== 'new' && <SmallButton onClick={() => setEditing('new')}>+ Add</SmallButton>}
        >
            {editing === 'new' && <CredentialForm onClose={() => setEditing(null)} />}
            {items.length === 0 && editing !== 'new' && (
                <p className="p-6 text-gray-600">Nothing listed yet. Add your certifications, work experience, schooling and awards so parents know your background.</p>
            )}
            {items.map((item) =>
                editing === item.id ? (
                    <CredentialForm key={item.id} item={item} onClose={() => setEditing(null)} />
                ) : (
                    <CredentialRow key={item.id} item={item} onEdit={() => setEditing(item.id)} />
                ),
            )}
        </Panel>
    );
}

function ReviewsCard({ reviews, rating }) {
    return (
        <Panel title="Reviews">
            <div className="border-b border-black/40 bg-[#EAF1D1] px-6 py-4">
                {rating.average ? (
                    <div className="flex items-center gap-4">
                        <span className="text-4xl font-bold" style={FONT_HEAD}>{rating.average}</span>
                        <div>
                            <Stars value={rating.average} />
                            <div className="text-gray-700">Based on verified bookings</div>
                        </div>
                    </div>
                ) : (
                    <p className="text-gray-700">No parent reviews yet.</p>
                )}
            </div>
            {reviews.map((review) => (
                <div key={review.id} className="border-b border-black/40 bg-[#EAF1D1] px-6 py-4 last:border-b-0">
                    <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold" style={FONT_HEAD}>{review.name}</span>
                        <span className="text-sm text-gray-600">{review.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Stars value={review.rating} size="text-base" />
                        <span className="text-sm">{review.rating}.0</span>
                    </div>
                    {review.comment && <p className="mt-1 text-gray-800">&ldquo;{review.comment}&rdquo;</p>}
                </div>
            ))}
        </Panel>
    );
}

export default function EditProfile({ profile, reviews = [], rating, status }) {
    const flash = {
        'availability-updated': 'Availability saved.',
        'portfolio-updated': 'Portfolio updated.',
        'profile-updated': 'Profile saved.',
        'credential-added': 'Added to your profile.',
        'credential-updated': 'Changes saved.',
        'credential-removed': 'Removed from your profile.',
    }[status];

    return (
        <AuthenticatedLayout
            header={<h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>My profile</h1>}
        >
            <Head title="My Profile" />

            <div className="space-y-6 px-6 pb-12 pt-4 sm:px-8">
                {flash && <p className="rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] p-3">{flash}</p>}
                <HeaderCard profile={profile} rating={rating} />
                <div className="grid gap-6 lg:grid-cols-5">
                    <div className="space-y-6 lg:col-span-3">
                        <AboutCard profile={profile} />
                        <PortfolioCard profile={profile} />
                        <CredentialsCard items={profile.credentials} />
                    </div>
                    <div className="space-y-6 lg:col-span-2">
                        <AvailabilityCard profile={profile} />
                        <ReviewsCard reviews={reviews} rating={rating} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}