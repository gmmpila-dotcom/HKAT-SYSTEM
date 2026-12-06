import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import WeekAvailability from '@/Components/WeekAvailability';
import { CredentialTimeline, ProfileCover, SectionTitle, StatTile, SubjectChip, VerifiedBadge } from '@/Components/ProfileParts';
import { confirmAction } from '@/Components/ConfirmDialog';
import { fmtTime, initials } from '@/utils/format';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    DetailList, EmptyState, INPUT, InlineError, LABEL, ModalFooter, ModalHeader, PAGE, PageHeader, SearchInput, Segmented, inlineError,
} from '../Partials/AdminUi';

const FILTERS = [
    ['all', 'All'],
    ['academic', 'Academic'],
    ['arts', 'Arts'],
    ['special', 'Special Teaching'],
    ['verify', 'Needs verification'],
];

const CATEGORY_OPTIONS = [
    { key: 'academic', label: 'Academic Tutoring' },
    { key: 'arts', label: 'Art Lesson' },
    { key: 'special', label: 'Special Teaching' },
];
const CATEGORY_LABEL = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.key, c.label]));

const AVAILABILITY = {
    open: { label: 'Open for new students', dot: 'bg-[#006B6B]', text: 'text-[#006B6B]' },
    limited: { label: 'Limited slots', dot: 'bg-[#C99A00]', text: 'text-[#8A6A00]' },
    full: { label: 'Fully booked', dot: 'bg-gray-500', text: 'text-gray-700' },
};

const DAYS = [['sun', 'Sun'], ['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat']];
const FIRST_HOUR = 7;
const LAST_HOUR = 20; // the last one-hour slot starts at 8:00 PM
const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);

const hhmm = (hour) => String(hour).padStart(2, '0') + ':00';
const shortHour = (hour) => (hour % 12 === 0 ? 12 : hour % 12) + (hour < 12 ? ' AM' : ' PM');

/** ['09:00','10:00','14:00'] -> "9:00 AM – 11:00 AM, 2:00 PM – 3:00 PM" */
function rangesText(times = []) {
    const hours = [...new Set(times.map((t) => Number(String(t).slice(0, 2))))].sort((a, b) => a - b);
    const ranges = [];
    hours.forEach((h) => {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h) last[1] = h + 1;
        else ranges.push([h, h + 1]);
    });
    return ranges.map(([from, to]) => fmtTime(hhmm(from)) + ' – ' + fmtTime(hhmm(to))).join(', ');
}

function weeklyHours(week = {}) {
    return DAYS.reduce((sum, [key]) => sum + (week[key] || []).length, 0);
}

function Avatar({ tutor, size = 'h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl' }) {
    return tutor.photo ? (
        <img src={tutor.photo} alt="" className={'shrink-0 rounded-2xl border-[1.5px] border-black object-cover ' + size} />
    ) : (
        <span className={'flex shrink-0 items-center justify-center rounded-2xl border-[1.5px] border-black bg-[#006B6B] font-bold text-white ' + size}>
            {initials(tutor.name)}
        </span>
    );
}

function Rating({ tutor }) {
    if (!tutor.rating) return <span className="text-sm text-gray-600">No reviews yet</span>;
    return (
        <span className="inline-flex items-center gap-1 text-sm text-gray-800">
            <Icon name="star" className="h-4 w-4 text-[#C99A00]" strokeWidth={2} />
            <span className="font-semibold">{Number(tutor.rating).toFixed(1)}</span>
            <span className="text-gray-600">({tutor.review_count} {tutor.review_count === 1 ? 'review' : 'reviews'})</span>
        </span>
    );
}

function SubjectChips({ subjects = [] }) {
    if (subjects.length === 0) return <span className="text-sm text-gray-600">No subjects listed</span>;
    return (
        <div className="flex flex-wrap gap-1.5">
            {subjects.map((subject) => <SubjectChip key={subject}>{subject}</SubjectChip>)}
        </div>
    );
}

function TutorCard({ tutor, onView, onEdit }) {
    const status = AVAILABILITY[tutor.availability] || AVAILABILITY.open;
    const openHours = weeklyHours(tutor.weekly_availability);

    return (
        <article className="flex flex-col rounded-3xl border-[1.5px] border-black bg-white p-4 sm:p-5">
            <div className="flex items-start gap-3 sm:gap-4">
                <Avatar tutor={tutor} />
                <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl font-bold leading-tight">{tutor.name}</h3>
                    {tutor.credential && <p className="truncate text-sm text-gray-700">{tutor.credential}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <VerifiedBadge verified={tutor.verified} />
                        <Rating tutor={tutor} />
                    </div>
                </div>
            </div>

            <div className="mt-4"><SubjectChips subjects={tutor.specializations} /></div>

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-black/20 pt-3 text-center">
                <div>
                    <dt className="text-xs text-gray-600">Students</dt>
                    <dd className="text-lg font-semibold">{tutor.students}</dd>
                </div>
                <div>
                    <dt className="text-xs text-gray-600">Booked this week</dt>
                    <dd className="text-lg font-semibold">{tutor.hours} h</dd>
                </div>
                <div>
                    <dt className="text-xs text-gray-600">Open hours / wk</dt>
                    <dd className="text-lg font-semibold">{openHours} h</dd>
                </div>
            </dl>

            <p className={'mt-3 flex items-center gap-2 text-sm font-medium ' + status.text}>
                <span className={'h-2.5 w-2.5 rounded-full ' + status.dot} />
                {status.label}
            </p>

            <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <Button variant="soft" icon="eye" className="flex-1" onClick={() => onView(tutor)}>View details</Button>
                <Button variant="secondary" icon="edit" onClick={() => onEdit(tutor)}>Edit</Button>
            </div>
        </article>
    );
}

function useVerifyToggle(tutor, onDone) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const toggle = async () => {
        const yes = await confirmAction(tutor.verified ? {
            title: 'Remove verification for ' + tutor.name + '?',
            message: 'They will be hidden from booking until verified again. Booked sessions stay as they are.',
            confirmLabel: 'Yes, remove verification',
            danger: true,
        } : {
            title: 'Verify ' + tutor.name + '?',
            message: 'Check their credentials first. Once verified, parents can see and book them.',
            confirmLabel: 'Yes, verify tutor',
        });
        if (!yes) return;
        setBusy(true);
        setError('');
        router.patch(route('admin.tutors.toggle-verified', tutor.id), {}, {
            preserveScroll: true,
            onSuccess: () => onDone?.(),
            onError: (e) => setError(inlineError(e) || 'The change couldn’t be saved. Please try again.'),
            onFinish: () => setBusy(false),
        });
    };

    return { toggle, busy, error };
}

function DetailsModal({ tutor, onClose, onEdit }) {
    const verify = useVerifyToggle(tutor, onClose);
    const week = tutor.weekly_availability || {};
    const credentials = tutor.credentials || [];
    const status = AVAILABILITY[tutor.availability] || AVAILABILITY.open;
    const types = (tutor.categories || []).map((c) => CATEGORY_LABEL[c] || c);

    return (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-h-[calc(100dvh-4rem)]">
            {/* Cover + identity */}
            <div className="relative shrink-0">
                <ProfileCover className="h-20 sm:h-24" />
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#1c1c1c] shadow-sm backdrop-blur hover:bg-white"
                >
                    <Icon name="close" className="h-5 w-5" strokeWidth={2.2} />
                </button>
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2 px-5 pb-4 sm:px-6">
                    <div className="relative z-10 -mt-10 shrink-0 sm:-mt-12">
                        <Avatar tutor={tutor} size="h-20 w-20 text-2xl sm:h-24 sm:w-24 sm:text-3xl rounded-3xl shadow-lg ring-4 ring-white" />
                    </div>
                    <div className="min-w-0 flex-1 basis-60">
                        <h2 className="font-display text-2xl font-bold leading-tight text-[#1c1c1c]">{tutor.name}</h2>
                        <p className="truncate text-sm text-gray-600">{tutor.email}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <VerifiedBadge verified={tutor.verified} />
                            <span className={'inline-flex items-center gap-1.5 text-xs font-semibold ' + status.text}>
                                <span className={'h-2 w-2 rounded-full ' + status.dot} />{status.label}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Scrolling body */}
            <div className="min-h-0 flex-1 overflow-y-auto border-t border-black/10 bg-[#FBFCF7] px-5 py-5 sm:px-6">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <StatTile icon="users" label="Students" value={tutor.students} />
                    <StatTile icon="calendar" label="Booked this week" value={tutor.hours + ' h'} />
                    <StatTile icon="clock" label="Open hours / week" value={weeklyHours(week) + ' h'} />
                    <StatTile icon="star" label={tutor.review_count ? `${tutor.review_count} review${tutor.review_count === 1 ? '' : 's'}` : 'No reviews yet'} value={tutor.rating ? Number(tutor.rating).toFixed(1) : '–'} />
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-6">
                        <section>
                            <SectionTitle icon="person">About</SectionTitle>
                            <p className={'whitespace-pre-line text-[15px] leading-relaxed ' + (tutor.bio ? 'text-gray-800' : 'text-gray-500')}>
                                {tutor.bio || 'No bio written yet.'}
                            </p>
                        </section>

                        <section>
                            <SectionTitle icon="book">Subjects</SectionTitle>
                            <SubjectChips subjects={tutor.specializations} />
                        </section>

                        <section>
                            <SectionTitle icon="graduate">Credentials</SectionTitle>
                            <CredentialTimeline
                                items={credentials}
                                emptyText="The tutor hasn’t added any certifications, education or experience yet."
                            />
                        </section>
                    </div>

                    <div className="min-w-0 space-y-6">
                        <section>
                            <SectionTitle icon="info">Details</SectionTitle>
                            <DetailList rows={[
                                ['Tutor type', types.join(', ') || '–'],
                                ['Experience', tutor.years_experience || '–'],
                                ['Phone', tutor.phone || 'Not on file'],
                            ]} />
                        </section>

                        <section>
                            <SectionTitle icon="clock">Weekly availability</SectionTitle>
                            <WeekAvailability week={week} emptyText="No hours saved yet. Use Edit to set them." />
                        </section>
                    </div>
                </div>

                <div className="mt-4"><InlineError message={verify.error} /></div>
            </div>

            {/* Actions stay visible */}
            <ModalFooter className="shrink-0 justify-between bg-white">
                {tutor.verified ? (
                    <Link href={route('tutors.show', tutor.id)} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#006B6B] hover:underline">
                        View public profile<Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                    </Link>
                ) : <span />}
                <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" icon="edit" onClick={() => onEdit(tutor)}>Edit</Button>
                    <Button
                        variant={tutor.verified ? 'dangerOutline' : 'primary'}
                        icon={tutor.verified ? 'close' : 'shield'}
                        busy={verify.busy}
                        busyLabel="Saving..."
                        onClick={verify.toggle}
                    >
                        {tutor.verified ? 'Remove verification' : 'Verify tutor'}
                    </Button>
                </div>
            </ModalFooter>
        </div>
    );
}

function FieldError({ message }) {
    return message ? <p className="mt-1 text-sm text-[#B42318]">{message}</p> : null;
}

function AddTutorModal({ onClose }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        category: 'academic',
        specialization: '',
    });

    const submit = (event) => {
        event.preventDefault();
        post(route('admin.tutors.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    return (
        <form onSubmit={submit}>
            <ModalHeader title="Add tutor" subtitle="A temporary password is shown once after you add the tutor." onClose={onClose} />
            <div className="space-y-4 px-5 py-5 sm:px-6">
                <div>
                    <label className={LABEL} htmlFor="add-name">Full name</label>
                    <input id="add-name" type="text" className={INPUT + ' mt-1'} placeholder="e.g. Katrina Lopez" value={data.name} onChange={(e) => setData('name', e.target.value)} autoComplete="off" />
                    <FieldError message={errors.name} />
                </div>
                <div>
                    <label className={LABEL} htmlFor="add-email">Email address</label>
                    <input id="add-email" type="email" className={INPUT + ' mt-1'} placeholder="name@happykidsart.ph" value={data.email} onChange={(e) => setData('email', e.target.value)} autoComplete="off" />
                    <FieldError message={errors.email} />
                </div>
                <div>
                    <label className={LABEL} htmlFor="add-category">Tutor type</label>
                    <select id="add-category" className={INPUT + ' mt-1'} value={data.category} onChange={(e) => setData('category', e.target.value)}>
                        {CATEGORY_OPTIONS.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
                    </select>
                    <FieldError message={errors.category} />
                </div>
                <div>
                    <label className={LABEL} htmlFor="add-subjects">Subjects</label>
                    <input id="add-subjects" type="text" className={INPUT + ' mt-1'} placeholder="e.g. Math, Science" value={data.specialization} onChange={(e) => setData('specialization', e.target.value)} />
                    <p className="mt-1 text-xs text-gray-600">Separate several subjects with commas.</p>
                    <FieldError message={errors.specialization} />
                </div>
            </div>
            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" icon="plus" busy={processing} busyLabel="Adding...">Add tutor</Button>
            </ModalFooter>
        </form>
    );
}

function DetailsForm({ tutor, onClose }) {
    const { data, setData, patch, processing, errors } = useForm({
        categories: tutor.categories || [],
        specializations: (tutor.specializations || []).join(', '),
        credential: tutor.credential || '',
        years_experience: tutor.years_experience || '',
    });
    const verify = useVerifyToggle(tutor, onClose);
    const [removing, setRemoving] = useState(false);
    const [removeError, setRemoveError] = useState('');

    const toggle = (key) => {
        setData('categories', data.categories.includes(key)
            ? data.categories.filter((item) => item !== key)
            : [...data.categories, key]);
    };

    const submit = (event) => {
        event.preventDefault();
        patch(route('admin.tutors.update', tutor.id), { preserveScroll: true, onSuccess: onClose });
    };

    const remove = async () => {
        const yes = await confirmAction({
            title: 'Remove ' + tutor.name + '?',
            message: 'Their tutor account will be removed permanently. This can’t be undone.',
            confirmLabel: 'Yes, remove tutor',
            danger: true,
        });
        if (!yes) return;
        setRemoving(true);
        setRemoveError('');
        router.delete(route('admin.tutors.destroy', tutor.id), {
            preserveScroll: true,
            onSuccess: onClose,
            onError: (e) => setRemoveError(inlineError(e) || 'This tutor couldn’t be removed.'),
            onFinish: () => setRemoving(false),
        });
    };

    return (
        <form onSubmit={submit}>
            <div className="space-y-4 px-5 py-5 sm:px-6">
                <div>
                    <p className={LABEL}>Tutor type</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                        {CATEGORY_OPTIONS.map((option) => {
                            const on = data.categories.includes(option.key);
                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => toggle(option.key)}
                                    className={'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[1.5px] border-black px-3.5 text-sm font-semibold ' + (on ? 'bg-[#B3DFDF]' : 'bg-white hover:bg-gray-50')}
                                >
                                    {on && <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />}
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                    <FieldError message={errors.categories} />
                </div>
                <div>
                    <label className={LABEL} htmlFor="edit-subjects">Subjects</label>
                    <input id="edit-subjects" type="text" className={INPUT + ' mt-1'} value={data.specializations} onChange={(e) => setData('specializations', e.target.value)} />
                    <p className="mt-1 text-xs text-gray-600">Separate several subjects with commas.</p>
                    <FieldError message={errors.specializations} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label className={LABEL} htmlFor="edit-credential">Headline credential</label>
                        <input id="edit-credential" type="text" className={INPUT + ' mt-1'} value={data.credential} onChange={(e) => setData('credential', e.target.value)} />
                        <FieldError message={errors.credential} />
                    </div>
                    <div>
                        <label className={LABEL} htmlFor="edit-years">Years of experience</label>
                        <input id="edit-years" type="text" className={INPUT + ' mt-1'} value={data.years_experience} onChange={(e) => setData('years_experience', e.target.value)} />
                        <FieldError message={errors.years_experience} />
                    </div>
                </div>
            </div>

            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button type="submit" icon="check" busy={processing} busyLabel="Saving...">Save details</Button>
            </ModalFooter>

            <div className="space-y-3 border-t border-black/15 bg-[#FBF8F3] px-5 py-4 sm:px-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">Account</p>
                <div className="flex flex-wrap gap-2">
                    <Button
                        variant={tutor.verified ? 'secondary' : 'primary'}
                        size="sm"
                        icon={tutor.verified ? 'close' : 'shield'}
                        busy={verify.busy}
                        busyLabel="Saving..."
                        onClick={verify.toggle}
                    >
                        {tutor.verified ? 'Remove verification' : 'Verify tutor'}
                    </Button>
                    <Button variant="dangerOutline" size="sm" icon="trash" busy={removing} busyLabel="Removing..." onClick={remove}>Remove tutor</Button>
                </div>
                <InlineError message={verify.error || removeError} />
            </div>
        </form>
    );
}

function AvailabilityForm({ tutor, onClose }) {
    const initial = Object.fromEntries(DAYS.map(([key]) => [key, new Set((tutor.weekly_availability?.[key] || []).map((t) => Number(String(t).slice(0, 2))))]));
    const [week, setWeek] = useState(initial);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const flip = (day, hour) => setWeek((current) => {
        const next = new Set(current[day]);
        next.has(hour) ? next.delete(hour) : next.add(hour);
        return { ...current, [day]: next };
    });
    const setDay = (day, hours) => setWeek((current) => ({ ...current, [day]: new Set(hours) }));
    const copyToWeekdays = (day) => setWeek((current) => ({
        ...current,
        ...Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri'].map((d) => [d, new Set(current[day])])),
    }));

    const total = DAYS.reduce((sum, [key]) => sum + week[key].size, 0);

    const save = () => {
        const availability = Object.fromEntries(DAYS.map(([key]) => [key, [...week[key]].sort((a, b) => a - b).map(hhmm)]));
        setBusy(true);
        setError('');
        router.put(route('admin.tutors.availability.update', tutor.id), { availability }, {
            preserveScroll: true,
            onSuccess: onClose,
            onError: (e) => setError(inlineError(e) || 'The availability couldn’t be saved. Please try again.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <div>
            <div className="space-y-4 px-5 py-5 sm:px-6">
                <p className="text-sm text-gray-700">
                    Tap the one-hour slots {tutor.name.split(' ')[0]} can teach. Auto-assign and booking use these hours.
                    <span className="ml-1 font-semibold text-gray-900">{total} hrs / week</span>
                </p>
                {DAYS.map(([key, label]) => (
                    <div key={key} className="rounded-2xl border border-black/20 p-3">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">{label}<span className="ml-2 text-xs font-normal text-gray-600">{week[key].size} hrs</span></span>
                            <span className="flex gap-1 text-xs">
                                {week[key].size > 0 && key !== 'sun' && key !== 'sat' && (
                                    <button type="button" onClick={() => copyToWeekdays(key)} className="rounded-full px-2 py-1 font-semibold text-[#006B6B] hover:bg-[#EAF1D1]">Copy to Mon&ndash;Fri</button>
                                )}
                                <button type="button" onClick={() => setDay(key, week[key].size ? [] : [9, 10, 11, 13, 14, 15, 16])} className="rounded-full px-2 py-1 font-semibold text-[#006B6B] hover:bg-[#EAF1D1]">
                                    {week[key].size ? 'Clear' : 'Fill 9–5'}
                                </button>
                            </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 min-[420px]:grid-cols-5 sm:grid-cols-7">
                            {HOURS.map((hour) => {
                                const on = week[key].has(hour);
                                return (
                                    <button
                                        key={hour}
                                        type="button"
                                        aria-pressed={on}
                                        aria-label={label + ' ' + fmtTime(hhmm(hour))}
                                        title={fmtTime(hhmm(hour)) + ' – ' + fmtTime(hhmm(hour + 1))}
                                        onClick={() => flip(key, hour)}
                                        className={'h-10 whitespace-nowrap rounded-lg border text-xs font-semibold transition-colors ' + (on ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black/25 bg-white text-gray-700 hover:bg-[#EAF1D1]')}
                                    >
                                        {shortHour(hour)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
                <InlineError message={error} />
            </div>
            <ModalFooter>
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button icon="check" busy={busy} busyLabel="Saving..." onClick={save}>Save availability</Button>
            </ModalFooter>
        </div>
    );
}

function EditTutorModal({ tutor, onClose }) {
    const [tab, setTab] = useState('details');

    return (
        <>
            <ModalHeader title={'Edit ' + tutor.name} subtitle={tutor.email} onClose={onClose} />
            <div className="border-b border-black/15 px-5 pt-3 sm:px-6">
                <Segmented label="Edit section" value={tab} onChange={setTab} options={[['details', 'Details'], ['availability', 'Availability']]} />
                <div className="h-3" />
            </div>
            {tab === 'details' ? <DetailsForm tutor={tutor} onClose={onClose} /> : <AvailabilityForm tutor={tutor} onClose={onClose} />}
        </>
    );
}

export default function Index({ tutors = [], counts = {}, notice = {} }) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [adding, setAdding] = useState(false);
    const [viewingId, setViewingId] = useState(null);
    const [editingId, setEditingId] = useState(null);

    // Look tutors up by id so an open pop-up shows fresh data after a save.
    const viewing = tutors.find((t) => t.id === viewingId) || null;
    const editing = tutors.find((t) => t.id === editingId) || null;

    const needle = query.trim().toLowerCase();
    const rows = tutors.filter((tutor) => {
        const inFilter = filter === 'all'
            || (filter === 'verify' ? !tutor.verified : (tutor.categories || []).includes(filter));
        const text = (tutor.name + ' ' + (tutor.specializations || []).join(' ')).toLowerCase();
        return inFilter && text.includes(needle);
    });

    const total = counts.total || 0;
    const awaiting = counts.awaiting || 0;

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    title="Tutors"
                    subtitle={total + ' ' + (total === 1 ? 'tutor' : 'tutors') + ' · ' + awaiting + ' awaiting verification'}
                />
            }
        >
            <Head title="Tutors" />

            <div className={PAGE}>
                {notice.tempPassword && (
                    <div className="flex items-start gap-3 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] p-4">
                        <Icon name="lock" className="mt-0.5 h-5 w-5 shrink-0 text-[#006B6B]" />
                        <div className="min-w-0">
                            <p className="font-semibold">Tutor added. Temporary password for {notice.tutorEmail}:</p>
                            <p className="mt-1 break-all"><span className="rounded-lg border border-black/20 bg-white px-2 py-0.5 font-mono">{notice.tempPassword}</span></p>
                            <p className="mt-1 text-sm text-gray-700">Share it privately. It is shown only once, and the tutor can change it in Settings.</p>
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <SearchInput value={query} onChange={setQuery} placeholder="Search by name or subject" className="w-full lg:max-w-xs" />
                    <div className="min-w-0 lg:flex-1">
                        <Segmented label="Filter tutors" value={filter} onChange={setFilter} options={FILTERS.map(([key, label]) => [key, key === 'verify' && awaiting ? label + ' (' + awaiting + ')' : label])} />
                    </div>
                    <Button icon="plus" onClick={() => setAdding(true)} className="self-start lg:self-auto">Add tutor</Button>
                </div>

                {rows.length === 0 ? (
                    <div className="rounded-3xl border-[1.5px] border-dashed border-black/40 bg-white">
                        <EmptyState icon="users" title={tutors.length === 0 ? 'No tutors yet' : 'No tutors match'}>
                            {tutors.length === 0 ? 'Use Add tutor to create the first one.' : 'Try another name, subject or filter.'}
                        </EmptyState>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {rows.map((tutor) => (
                            <TutorCard key={tutor.id} tutor={tutor} onView={(t) => setViewingId(t.id)} onEdit={(t) => setEditingId(t.id)} />
                        ))}
                    </div>
                )}
            </div>

            <Modal show={adding} onClose={() => setAdding(false)} maxWidth="md">
                <AddTutorModal onClose={() => setAdding(false)} />
            </Modal>
            <Modal show={viewing !== null} onClose={() => setViewingId(null)} maxWidth="4xl">
                {viewing && (
                    <DetailsModal
                        tutor={viewing}
                        onClose={() => setViewingId(null)}
                        onEdit={(t) => { setViewingId(null); setEditingId(t.id); }}
                    />
                )}
            </Modal>
            <Modal show={editing !== null} onClose={() => setEditingId(null)} maxWidth="2xl">
                {editing && <EditTutorModal key={editing.id} tutor={editing} onClose={() => setEditingId(null)} />}
            </Modal>
        </AuthenticatedLayout>
    );
}
