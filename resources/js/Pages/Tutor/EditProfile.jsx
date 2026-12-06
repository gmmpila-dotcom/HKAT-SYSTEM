import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';
import WeekAvailability, { weekHourCount } from '@/Components/WeekAvailability';
import { CredentialTimeline, ProfileCard, ProfileCover, SectionTitle, StatTile, SubjectChip, VerifiedBadge } from '@/Components/ProfileParts';
import { fmtTime, formatDate, initials } from '@/utils/format';
import { Head, router, useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';

const DAYS = [['sun', 'SUN'], ['mon', 'MON'], ['tue', 'TUE'], ['wed', 'WED'], ['thu', 'THU'], ['fri', 'FRI'], ['sat', 'SAT']];
const FIELD = 'block w-full rounded-2xl border border-black bg-white px-3 py-2 focus:border-[#006B6B] focus:ring-[#006B6B]';
// Errors the layout already shows as a toast; don't repeat them on the page.
const GLOBAL_ERRORS = ['session', 'payment', 'database'];

function firstError(errors, fallback) {
    const key = Object.keys(errors || {}).find((k) => !GLOBAL_ERRORS.includes(k));
    if (key) return errors[key];
    return Object.keys(errors || {}).length ? '' : fallback;
}

// "5" -> "5 years of experience", "5 years" -> "5 years of experience", "Since 2019" -> "Experience: Since 2019".
function experienceText(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (/^\d+(\.\d+)?\+?$/.test(text)) return text + (text === '1' ? ' year' : ' years') + ' of experience';
    if (/\byears?\b/i.test(text)) return /experience/i.test(text) ? text : text + ' of experience';
    return 'Experience: ' + text;
}

function Stars({ value, className = 'h-5 w-5' }) {
    const filled = Math.max(0, Math.min(5, Math.round(value)));
    return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name="star" className={className + (i <= filled ? ' fill-[#F5B800] text-[#E0A800]' : ' text-gray-300')} strokeWidth={1.5} />
            ))}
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

function Panel(props) {
    return <ProfileCard {...props} bodyClass="" />;
}

function ErrorText({ children }) {
    return children ? <p className="mt-2 text-sm text-red-700" role="alert">{children}</p> : null;
}

// Phone photos are often several MB; shrink to a 1200 px JPEG before uploading.
async function shrink(file, longest = 1200) {
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.88));
        if (!blob) return file;
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } catch (error) {
        return file;
    }
}

function PhotoPicker({ profile }) {
    const input = useRef(null);
    const { setData, post, processing, errors, transform } = useForm({ photo: null });

    const pick = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const small = await shrink(file);
        setData('photo', small);
        transform(() => ({ photo: small }));
        post(route('tutor.photo.update'), { forceFormData: true, preserveScroll: true });
    };

    return (
        <div className="relative z-10 -mt-14 shrink-0 sm:-mt-16">
            <div className="relative">
                {profile.photo ? (
                    <img src={profile.photo} alt={profile.name} className="h-28 w-28 rounded-3xl border-2 border-black bg-white object-cover shadow-lg ring-4 ring-white sm:h-32 sm:w-32" />
                ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-3xl border-2 border-black bg-[#006B6B] text-4xl font-bold text-white shadow-lg ring-4 ring-white sm:h-32 sm:w-32">
                        {initials(profile.name)}
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => input.current?.click()}
                    disabled={processing}
                    aria-label={profile.photo ? 'Change profile photo' : 'Add a profile photo'}
                    title={profile.photo ? 'Change photo' : 'Add a photo'}
                    className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-[#006B6B] shadow-md transition hover:bg-[#EAF1D1] disabled:opacity-60"
                >
                    {processing ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#006B6B] border-t-transparent" aria-hidden="true" />
                    ) : (
                        <Icon name="camera" className="h-5 w-5 text-[#006B6B]" />
                    )}
                </button>
                <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
            </div>
            {errors.photo && <p className="mt-3 max-w-[10rem] text-sm text-red-700" role="alert">{errors.photo}</p>}
        </div>
    );
}

function HeaderCard({ profile, rating }) {
    const [adding, setAdding] = useState(false);
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(null); // 'add' or the item being removed
    const [error, setError] = useState('');
    const specs = profile.specializations || [];

    const add = (event) => {
        event.preventDefault();
        const clean = value.trim();
        if (!clean) return;
        if (specs.some((s) => s.toLowerCase() === clean.toLowerCase())) {
            setError('“' + clean + '” is already on your profile.');
            return;
        }
        setBusy('add');
        setError('');
        saveProfile(profile, { specializations: [...specs, clean] }, {
            onSuccess: () => { setValue(''); setAdding(false); },
            onError: (errors) => setError(firstError(errors, 'Could not add it. Please try again.')),
            onFinish: () => setBusy(null),
        });
    };

    const remove = async (item) => {
        const yes = await confirmAction({
            title: 'Remove “' + item + '”?',
            message: 'It will no longer show on your profile or be used to match you with students.',
            confirmLabel: 'Yes, remove',
            danger: true,
        });
        if (!yes) return;
        setBusy(item);
        setError('');
        saveProfile(profile, { specializations: specs.filter((s) => s !== item) }, {
            onError: (errors) => setError(firstError(errors, 'Could not remove it. Please try again.')),
            onFinish: () => setBusy(null),
        });
    };

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <ProfileCover />
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                    <PhotoPicker profile={profile} />
                    <div className="min-w-0 flex-1 basis-56 pt-3">
                        <h2 className="font-display text-2xl font-bold leading-tight text-[#1c1c1c] sm:text-3xl">{profile.name}</h2>
                        {profile.credential && <p className="mt-0.5 text-sm text-gray-700">{profile.credential}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <VerifiedBadge verified={profile.verified} />
                            {rating.average ? (
                                <span className="inline-flex items-center gap-1.5 text-sm">
                                    <Stars value={rating.average} className="h-4 w-4" />
                                    {rating.average} ({rating.count})
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4DC] px-2.5 py-0.5 text-xs font-semibold text-[#7a5b00]">
                                    <Icon name="sparkles" className="h-3.5 w-3.5" /> New on HKAT
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <StatTile icon="star" label={rating.count ? rating.count + (rating.count === 1 ? ' review' : ' reviews') : 'No reviews yet'} value={rating.average || '–'} />
                    <StatTile icon="book" label="Subjects" value={specs.length} />
                    <StatTile icon="clock" label="Open hours / week" value={weekHourCount(profile.availability || {}) + ' h'} />
                    <StatTile icon="graduate" label="Credentials" value={(profile.credentials || []).length} />
                </div>

                <div className="mt-5 rounded-2xl border border-black/10 bg-[#FBFCF7] p-4">
                    <SectionTitle icon="book">Subjects</SectionTitle>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {specs.map((item) => (
                            <SubjectChip key={item} onRemove={() => remove(item)} removing={busy === item} disabled={busy !== null}>{item}</SubjectChip>
                        ))}
                        {specs.length === 0 && !adding && <span className="text-sm text-gray-600">None yet. Add the subjects you teach.</span>}
                        {adding ? (
                            <form onSubmit={add} className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                <input
                                    autoFocus
                                    value={value}
                                    maxLength={60}
                                    onChange={(e) => { setValue(e.target.value); setError(''); }}
                                    placeholder="e.g. Face Painting"
                                    aria-label="New subject"
                                    className="min-w-0 flex-1 rounded-full border border-black/30 px-4 py-1.5 text-sm focus:border-[#006B6B] focus:ring-[#006B6B] sm:w-56 sm:flex-none"
                                />
                                <Button type="submit" size="sm" busy={busy === 'add'} busyLabel="Adding..." disabled={!value.trim()}>Add</Button>
                                <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setValue(''); setError(''); }} disabled={busy === 'add'}>Cancel</Button>
                            </form>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setAdding(true)}
                                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-dashed border-[#006B6B]/60 px-3.5 py-1 text-sm font-semibold text-[#006B6B] hover:bg-[#EAF1D1]"
                            >
                                <Icon name="plus" className="h-4 w-4" strokeWidth={2.2} /> Add subject
                            </button>
                        )}
                    </div>
                    <ErrorText>{error}</ErrorText>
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
    const [errors, setErrors] = useState({});

    const begin = () => {
        setBio(profile.bio || '');
        setYears(profile.years_experience || '');
        setErrors({});
        setEditing(true);
    };

    const save = () => {
        setBusy(true);
        setErrors({});
        saveProfile(profile, { bio, years_experience: String(years).trim() }, {
            onSuccess: () => setEditing(false),
            onError: (errs) => setErrors(errs),
            onFinish: () => setBusy(false),
        });
    };

    const general = firstError(errors, '');

    return (
        <Panel
            title="About"
            icon="person"
            action={
                editing ? (
                    <span className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => setEditing(false)} disabled={busy}>Cancel</Button>
                        <Button size="sm" onClick={save} busy={busy} busyLabel="Saving...">Save</Button>
                    </span>
                ) : (
                    <Button size="sm" variant="secondary" icon="edit" onClick={begin}>Edit</Button>
                )
            }
        >
            <div className="p-5 sm:p-6">
                {editing ? (
                    <div className="space-y-4">
                        <label className="block">
                            <span className="text-sm font-semibold">Bio</span>
                            <textarea
                                value={bio}
                                maxLength={5000}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Tell parents how you teach and what kids enjoy in your sessions."
                                className={FIELD + ' mt-1 min-h-[140px]'}
                            />
                            {errors.bio && <ErrorText>{errors.bio}</ErrorText>}
                        </label>
                        <label className="block max-w-xs">
                            <span className="text-sm font-semibold">Years of experience</span>
                            <input
                                value={years}
                                inputMode="numeric"
                                maxLength={50}
                                onChange={(e) => setYears(e.target.value)}
                                placeholder="e.g. 5"
                                className={FIELD + ' mt-1'}
                            />
                            <span className="mt-1 block text-xs text-gray-600">A number is best, like 5.</span>
                            {errors.years_experience && <ErrorText>{errors.years_experience}</ErrorText>}
                        </label>
                        {!errors.bio && !errors.years_experience && <ErrorText>{general}</ErrorText>}
                    </div>
                ) : (
                    <>
                        <p className={'whitespace-pre-line text-[15px] leading-relaxed ' + (profile.bio ? 'text-gray-800' : 'text-gray-500')}>
                            {profile.bio || 'Add a short bio so parents can get to know you.'}
                        </p>
                        {profile.years_experience && (
                            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#EAF1D1] px-3 py-1 text-sm font-semibold text-[#2F4A22]">
                                <Icon name="trend" className="h-4 w-4" /> {experienceText(profile.years_experience)}
                            </p>
                        )}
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
            className="rounded-xl border border-black py-1.5 pl-2 pr-7 text-sm focus:border-[#006B6B] focus:ring-[#006B6B]"
        >
            {options.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
        </select>
    );
}

function AvailabilityCard({ profile }) {
    const [editing, setEditing] = useState(false);
    const [days, setDays] = useState({});
    const [busy, setBusy] = useState(false);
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

    // "Availability saved." comes from the page toast after the save.
    const save = () => {
        const availability = {};
        DAYS.forEach(([key]) => { availability[key] = toTimes(days[key] || []); });
        setBusy(true);
        router.patch(route('tutor.availability.update'), { availability }, {
            preserveScroll: true,
            onSuccess: () => { setEditing(false); setFailed(''); },
            onError: (errs) => setFailed(firstError(errs, 'Could not save. Please check the times and try again.')),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Panel
            id="availability"
            title="Availability"
            icon="clock"
            action={
                editing ? (
                    <span className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => setEditing(false)} disabled={busy}>Cancel</Button>
                        <Button size="sm" onClick={save} busy={busy} busyLabel="Saving...">Save</Button>
                    </span>
                ) : (
                    <Button size="sm" variant="secondary" icon="edit" onClick={begin}>Edit</Button>
                )
            }
        >
            {failed && <p className="bg-red-50 px-5 py-2 text-sm text-red-800 sm:px-6" role="alert">{failed}</p>}

            {!editing ? (
                <div className="p-4 sm:p-5">
                    <WeekAvailability week={profile.availability || {}} emptyText="No hours yet. Tap Edit to add the times you can teach." />
                </div>
            ) : (
                <div>
                    {DAYS.map(([key, label]) => {
                        const ranges = days[key] || [];
                        const on = ranges.length > 0;
                        return (
                            <div key={key} className="border-b border-black/15 px-5 py-3 last:border-b-0 sm:px-6">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="w-10 font-bold">{label}</span>
                                    <Switch on={on} label={label + ' available'} onChange={(value) => setDay(key, value ? [[8, 17]] : [])} />
                                    {!on && <span className="text-gray-600">Not available</span>}
                                    {on && (
                                        <button type="button" onClick={() => copyToAll(key)} className="ml-auto min-h-[32px] text-sm font-medium text-[#006B6B] hover:underline">
                                            Copy to all days
                                        </button>
                                    )}
                                </div>
                                {on && (
                                    <div className="mt-2 space-y-2 sm:pl-[3.25rem]">
                                        {ranges.map(([from, to], index) => (
                                            <div key={index} className="flex flex-wrap items-center gap-2">
                                                <HourSelect label={label + ' from'} value={from} from={FIRST_HOUR} to={LAST_END - 1} onChange={(h) => setRange(key, index, 0, h)} />
                                                <span className="text-sm">to</span>
                                                <HourSelect label={label + ' to'} value={to} from={FIRST_HOUR + 1} to={LAST_END} onChange={(h) => setRange(key, index, 1, h)} />
                                                <button
                                                    type="button"
                                                    onClick={() => setDay(key, ranges.filter((_, i) => i !== index))}
                                                    aria-label={'Remove ' + label + ' ' + hourLabel(from) + ' to ' + hourLabel(to)}
                                                    className="flex h-9 w-9 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 hover:text-red-700"
                                                >
                                                    <Icon name="close" className="h-4 w-4" strokeWidth={2.2} />
                                                </button>
                                            </div>
                                        ))}
                                        {ranges[ranges.length - 1][1] < LAST_END && (
                                            <button type="button" onClick={() => addRange(key)} className="inline-flex min-h-[32px] items-center gap-1 text-sm font-medium text-[#006B6B] hover:underline">
                                                <Icon name="plus" className="h-4 w-4" /> Add another time
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
            <p className="flex items-start gap-2 border-t border-black/10 bg-[#FBFCF7] px-5 py-3 text-sm text-gray-600 sm:px-6">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B6B]" />
                The studio uses this when assigning sessions. Parents can book you during these hours.
            </p>
        </Panel>
    );
}

function PortfolioCard({ profile }) {
    const [open, setOpen] = useState(false);
    const [removing, setRemoving] = useState(null);
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({ image: null, title: '', tag: '' });
    const items = profile.portfolio || [];

    const close = () => { reset(); clearErrors(); setOpen(false); };

    const submit = (event) => {
        event.preventDefault();
        post(route('tutor.portfolio.store'), {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: close,
        });
    };

    const remove = async (index) => {
        const yes = await confirmAction({
            title: 'Remove this image?',
            message: 'It will be removed from your portfolio. Parents won’t see it anymore.',
            confirmLabel: 'Yes, remove image',
            danger: true,
        });
        if (!yes) return;
        setRemoving(index);
        router.delete(route('tutor.portfolio.destroy', { index }), { preserveScroll: true, onFinish: () => setRemoving(null) });
    };

    return (
        <Panel
            title="Portfolio"
            icon="image"
            action={open
                ? <Button size="sm" variant="secondary" onClick={close} disabled={processing}>Cancel</Button>
                : <Button size="sm" variant="secondary" icon="upload" onClick={() => setOpen(true)}>Upload image</Button>}
        >
            {open && (
                <form onSubmit={submit} className="space-y-3 border-b border-black/10 bg-[#FBFCF7] p-5 sm:p-6">
                    <label className="block">
                        <span className="text-sm font-semibold">Image (JPG, PNG or WebP, up to 4 MB)</span>
                        <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => setData('image', e.target.files[0] || null)}
                            className="mt-1 block w-full text-sm file:mr-3 file:rounded-full file:border file:border-black file:bg-white file:px-4 file:py-1.5 file:text-sm file:font-semibold"
                        />
                    </label>
                    {errors.image && <ErrorText>{errors.image}</ErrorText>}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input value={data.title} maxLength={80} onChange={(e) => setData('title', e.target.value)} placeholder="Title (optional)" aria-label="Title" className={FIELD} />
                        <input value={data.tag} maxLength={40} onChange={(e) => setData('tag', e.target.value)} placeholder="Tag, e.g. Mural" aria-label="Tag" className={FIELD} />
                    </div>
                    <Button type="submit" icon="upload" busy={processing} busyLabel="Uploading..." disabled={!data.image}>Upload</Button>
                </form>
            )}
            <div className="grid grid-cols-2 gap-3 p-5 sm:gap-4 sm:p-6 lg:grid-cols-3">
                {items.length === 0 && (
                    <p className="col-span-2 rounded-2xl border border-dashed border-black/20 px-4 py-5 text-center text-sm text-gray-600 lg:col-span-3">No portfolio images yet. Upload photos of your students&rsquo; work.</p>
                )}
                {items.map((item, index) => (
                    <figure key={item.path + index} className="overflow-hidden rounded-2xl border border-black/15 bg-white shadow-sm">
                        <img src={item.path} alt={item.title || 'Portfolio image'} className="aspect-[4/3] w-full object-cover" />
                        <figcaption className="flex items-start justify-between gap-1 p-2 text-sm">
                            <span className="min-w-0">
                                <span className="block truncate font-semibold">{item.title || 'Untitled'}</span>
                                {item.tag && <span className="block truncate text-xs text-gray-600">{item.tag}</span>}
                            </span>
                            <button
                                type="button"
                                onClick={() => remove(index)}
                                disabled={removing !== null}
                                aria-label={'Remove ' + (item.title || 'image')}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                            >
                                {removing === index
                                    ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                                    : <Icon name="trash" className="h-4 w-4" />}
                            </button>
                        </figcaption>
                    </figure>
                ))}
            </div>
        </Panel>
    );
}

const CREDENTIAL_TYPES = [
    ['certification', 'Certification', 'shield', 'bg-[#EAF1D1]'],
    ['experience', 'Experience', 'clipboard', 'bg-[#B3DFDF]'],
    ['education', 'Education', 'graduate', 'bg-[#E3EEF9]'],
    ['award', 'Award', 'star', 'bg-[#FDE08A]'],
];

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
        <form onSubmit={submit} className="m-4 space-y-3 rounded-2xl border border-[#006B6B]/40 bg-[#F4F8EC] p-4 sm:m-5">
            <div className="font-semibold">{item ? 'Edit: ' + item.title : 'Add a certification or experience'}</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <label className="block text-sm">Type
                    <select className={input} value={data.type} onChange={(e) => setData('type', e.target.value)}>
                        {CREDENTIAL_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
                <label className="block text-sm">Title
                    <input className={input} value={data.title} maxLength={255} onChange={(e) => setData('title', e.target.value)} placeholder="Certificate, job, school or award" />
                    {errors.title && <span className="text-red-700">{errors.title}</span>}
                </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
                <label className="block text-sm">Organization <span className="text-gray-600">(optional)</span>
                    <input className={input} value={data.organization} maxLength={255} onChange={(e) => setData('organization', e.target.value)} placeholder="School, company or event" />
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
            <div className="flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={onClose} disabled={processing}>Cancel</Button>
                <Button size="sm" type="submit" busy={processing} busyLabel="Saving...">Save</Button>
            </div>
        </form>
    );
}

function CredentialActions({ item, onEdit }) {
    const [busy, setBusy] = useState(false);

    const remove = async () => {
        const yes = await confirmAction({
            title: 'Remove this from your profile?',
            message: '“' + item.title + '” will be removed.',
            confirmLabel: 'Yes, remove',
            danger: true,
        });
        if (!yes) return;
        setBusy(true);
        router.delete(route('tutor.credentials.destroy', item.id), { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    const iconButton = 'flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white transition disabled:opacity-50';
    return (
        <>
            <button type="button" onClick={onEdit} disabled={busy} aria-label={'Edit ' + item.title} title="Edit" className={iconButton + ' text-gray-700 hover:bg-[#EAF1D1] hover:text-[#006B6B]'}>
                <Icon name="edit" className="h-4 w-4" />
            </button>
            <button type="button" onClick={remove} disabled={busy} aria-label={'Remove ' + item.title} title="Remove" className={iconButton + ' text-gray-700 hover:bg-red-50 hover:text-red-700'}>
                {busy ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> : <Icon name="trash" className="h-4 w-4" />}
            </button>
        </>
    );
}

function CredentialsCard({ items = [] }) {
    const [editing, setEditing] = useState(null); // null, 'new', or an item id
    const editingItem = items.find((i) => i.id === editing);

    return (
        <Panel
            title="Certifications & experience"
            icon="graduate"
            action={editing === null && <Button size="sm" variant="secondary" icon="plus" onClick={() => setEditing('new')}>Add</Button>}
        >
            <p className="flex items-center gap-2 border-b border-black/10 bg-[#FBFCF7] px-5 py-2 text-sm text-gray-700 sm:px-6">
                <Icon name="lock" className="h-4 w-4 shrink-0 text-[#006B6B]" />
                Only you and the studio see this list. Parents don&rsquo;t.
            </p>
            {editing === 'new' && <CredentialForm onClose={() => setEditing(null)} />}
            {editingItem && <CredentialForm key={editingItem.id} item={editingItem} onClose={() => setEditing(null)} />}
            <div className="p-5 sm:p-6">
                <CredentialTimeline
                    items={items.filter((i) => i.id !== editing)}
                    emptyText="Nothing listed yet. Add your certifications, work experience, schooling and awards so the studio knows your background."
                    renderActions={editing === null ? (item) => <CredentialActions item={item} onEdit={() => setEditing(item.id)} /> : undefined}
                />
            </div>
        </Panel>
    );
}

function ReviewsCard({ reviews, rating }) {
    return (
        <Panel title="Reviews" icon="star">
            <div className="border-b border-black/10 bg-[#FBFCF7] px-5 py-4 sm:px-6">
                {rating.average ? (
                    <div className="flex items-center gap-4">
                        <span className="font-display text-4xl font-bold">{rating.average}</span>
                        <div>
                            <Stars value={rating.average} />
                            <div className="text-sm text-gray-700">{rating.count} {rating.count === 1 ? 'review' : 'reviews'} from verified bookings</div>
                        </div>
                    </div>
                ) : (
                    <p className="text-gray-700">No parent reviews yet. Reviews appear here after completed sessions.</p>
                )}
            </div>
            {reviews.map((review) => (
                <div key={review.id} className="border-b border-black/10 px-5 py-4 last:border-b-0 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                        <span className="font-display text-lg font-semibold">{review.name}</span>
                        <span className="text-sm text-gray-600">{formatDate(review.date)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Stars value={review.rating} className="h-4 w-4" />
                        <span className="text-sm">{review.rating}.0</span>
                    </div>
                    {review.comment && <p className="mt-1 text-gray-800">&ldquo;{review.comment}&rdquo;</p>}
                </div>
            ))}
        </Panel>
    );
}

// Saved / removed notices come from the layout's toast.
export default function EditProfile({ profile, reviews = [], rating }) {
    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">My profile</h1>
                    <p className="text-gray-700">What parents and the studio see about you</p>
                </div>
            }
        >
            <Head title="My Profile" />

            <div className="space-y-6 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <HeaderCard profile={profile} rating={rating} />
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                    <div className="min-w-0 space-y-6 lg:col-span-3">
                        <AboutCard profile={profile} />
                        <PortfolioCard profile={profile} />
                        <CredentialsCard items={profile.credentials} />
                    </div>
                    <div className="min-w-0 space-y-6 lg:col-span-2">
                        <AvailabilityCard profile={profile} />
                        <ReviewsCard reviews={reviews} rating={rating} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
