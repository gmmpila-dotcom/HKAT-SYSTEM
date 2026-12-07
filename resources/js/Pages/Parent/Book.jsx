import { teacherName } from '@/utils/teacherName';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { DatePickerField, TimePickerField } from '@/Components/BookingPickers';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import TutorProfileModal from '@/Components/TutorProfileModal';
import { fmtTime, money, moneyExact } from '@/utils/format';
import { BRAND, STUDIO_PLACE } from '@/Pages/Parent/Receipt';

const PESO = '\u20B1';
const STUDIO = 'At the ' + BRAND + ' studio, ' + STUDIO_PLACE;
const RESERVE_NOTE = 'A session is reserved for your child once it is paid. After booking, you pay in Billing.';
const FIELD = 'mt-1 block w-full rounded-2xl border-[1.5px] border-black bg-white px-4 py-3 text-base focus:border-black focus:ring-0';

const KINDS = [
    { key: 'academic', label: 'Academic Tutoring', hint: 'Grades 1–10, by subject', category: 'academic', icon: 'book' },
    { key: 'art', label: 'Art Lesson', hint: 'Drawing, Painting', category: 'arts', icon: 'palette' },
    { key: 'special', label: 'Special Teaching', hint: 'For children with special needs', category: 'special', icon: 'heart' },
];

const ACADEMIC_SUBJECTS = ['Reading', 'Writing', 'Math', 'English', 'Science', 'Filipino', 'MAPEH', 'AP', 'Mandarin Chinese', 'Hokkien'];
const ART_SUBJECTS = ['Drawing', 'Painting'];

const LENGTHS = [
    { value: '1', label: '1 hour' },
    { value: '2', label: '2 hours' },
];

// Start times a parent can pick: whole hours from 7:00 AM to 8:00 PM,
// the same hours tutors choose from for their availability.
const START_HOURS = Array.from({ length: 14 }, (_, i) => String(i + 7).padStart(2, '0') + ':00');
const LAST_END = 21 * 60; // a session must end by 9:00 PM

// Places shown as buttons over the tutor's rate table.
const PLACES = [
    { key: 'onsite', label: 'On-site', note: STUDIO + '. Per hour.' },
    { key: 'home', label: 'Home based', note: 'Tutor travels to you: at least {home}/hr, plus fare.' },
    { key: 'online', label: 'Online class', note: 'Group class online: \u20B150 less than 1-on-1. Per hour.' },
    { key: 'online_1on1', label: 'Online 1-on-1', note: 'Same as the on-site rate. Per hour.' },
];

function addHours(start, hours) {
    if (!start) return '';
    const [h, m] = start.split(':').map(Number);
    const total = Math.min(h * 60 + m + Math.round(hours * 60), 23 * 60 + 59);
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

// "Book again" fills the form from an earlier booking; pick the matching kind.
function kindOf(subject) {
    if (ART_SUBJECTS.includes(subject)) return 'art';
    if (subject === 'Special Teaching') return 'special';
    return 'academic';
}

function todayIso() {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}

// The form is saved in this browser tab as the parent fills it in, so leaving
// the page (to add a child, check messages, ...) and coming back keeps it.
const DRAFT_KEY = 'hkat.bookingDraft';
const DRAFT_FIELDS = ['student_profile_id', 'tutor_id', 'subject', 'session_type', 'location_type', 'session_date', 'start_time'];

function readDraft(students, tutors) {
    try {
        const saved = JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) || 'null');
        if (!saved || typeof saved.data !== 'object') return null;
        const data = {};
        DRAFT_FIELDS.forEach((key) => { data[key] = typeof saved.data[key] === 'string' ? saved.data[key] : ''; });
        // Drop anything that is no longer valid.
        if (data.session_date && data.session_date < todayIso()) data.session_date = '';
        if (data.student_profile_id && !students.some((s) => String(s.id) === data.student_profile_id)) data.student_profile_id = '';
        if (data.tutor_id && !tutors.some((t) => String(t.id) === data.tutor_id)) data.tutor_id = '';
        const hasInput = DRAFT_FIELDS.some((key) => data[key] && !['session_type', 'location_type'].includes(key));
        if (!hasInput) return null;
        return {
            kind: ['academic', 'art', 'special'].includes(saved.kind) ? saved.kind : 'academic',
            length: typeof saved.length === 'string' ? saved.length : '1',
            data,
        };
    } catch {
        return null;
    }
}

function writeDraft(value) {
    try { window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(value)); } catch { /* private mode */ }
}

function clearDraft() {
    try { window.sessionStorage.removeItem(DRAFT_KEY); } catch { /* private mode */ }
}

function fmtDay(value) {
    if (!value) return '';
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit' });
}

function Section({ number, title, children }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF]">
            <div className="flex items-center gap-3 border-b border-black/30 px-4 py-3 sm:px-6 sm:py-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#006B6B] text-sm font-bold text-white">{number}</span>
                <h3 className="font-display text-xl font-bold sm:text-2xl">{title}</h3>
            </div>
            <div className="p-4 sm:p-6">{children}</div>
        </section>
    );
}

function Label({ children }) {
    return <span className="block font-semibold">{children}</span>;
}

function FieldError({ message }) {
    return message ? <p role="alert" className="mt-1 text-sm text-red-700">{message}</p> : null;
}

function Row({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span className="text-gray-800">{label}</span>
            <span className="min-w-0 text-right">{value}</span>
        </div>
    );
}

function TutorCard({ tutor, selected, unavailable, busyAt, onSelect, onView }) {
    const initials = tutor.name.split(' ').map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase();
    const look = unavailable
        ? 'cursor-not-allowed border-dashed border-gray-500 bg-gray-100'
        : selected
            ? 'cursor-pointer border-[#006B6B] bg-white ring-4 ring-[#006B6B]/25'
            : 'cursor-pointer border-black/60 bg-white hover:border-black';

    return (
        <div
            role="button"
            tabIndex={unavailable ? -1 : 0}
            aria-disabled={unavailable ? 'true' : 'false'}
            aria-pressed={selected ? 'true' : 'false'}
            onClick={unavailable ? undefined : onSelect}
            onKeyDown={(event) => {
                if (!unavailable && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onSelect();
                }
            }}
            className={'relative w-[85vw] max-w-xs shrink-0 snap-start rounded-3xl border-[1.5px] p-4 transition sm:w-80 sm:max-w-none ' + look}
        >
            {unavailable && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-gray-600 bg-white px-2.5 py-0.5 text-xs font-bold text-gray-700">
                    <Icon name="clock" className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Unavailable
                </span>
            )}
            {selected && !unavailable && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#006B6B] px-2.5 py-0.5 text-xs font-bold text-white">
                    <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} /> Selected
                </span>
            )}
            <div className="flex items-start gap-3">
                {tutor.photo ? (
                    <img src={tutor.photo} alt={tutor.name} className={'h-16 w-16 shrink-0 rounded-xl border border-black/40 object-cover sm:h-20 sm:w-20' + (unavailable ? ' opacity-60 grayscale' : '')} />
                ) : (
                    <div className={'flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white sm:h-20 sm:w-20 ' + (unavailable ? 'bg-gray-400' : 'bg-[#006B6B]')}>{initials}</div>
                )}
                <div className={'min-w-0 pt-6' + (unavailable ? ' text-gray-600' : '')}>
                    <div className="font-display text-lg font-bold leading-snug sm:text-xl">{teacherName(tutor.name)}</div>
                    {tutor.credential && <div className="text-sm text-gray-700">Verified tutor</div>}
                    <div className="mt-1 flex items-center gap-1 text-sm">
                        {tutor.rating ? (
                            <><Icon name="star" className="h-4 w-4 fill-current text-[#E8A317]" strokeWidth={1.4} /> {tutor.rating} <span className="text-gray-600">({tutor.review_count})</span></>
                        ) : 'No reviews yet'}
                    </div>
                </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
                {(tutor.subjects || []).slice(0, 6).map((subject) => (
                    <span key={subject} className={'rounded-full px-2.5 py-0.5 text-xs ' + (unavailable ? 'bg-gray-200 text-gray-600' : 'bg-[#B3DFDF]')}>{subject}</span>
                ))}
            </div>

            <button
                type="button"
                onClick={(event) => { event.stopPropagation(); onView(); }}
                onKeyDown={(event) => event.stopPropagation()}
                className={'mt-4 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] px-4 py-1.5 text-sm font-semibold transition hover:opacity-80 ' + (unavailable ? 'border-gray-500 bg-white text-gray-700' : 'border-black bg-[#EAF1D1]')}
            >
                <Icon name="person" className="h-4 w-4" /> View profile
            </button>

            {tutor.match && !unavailable && <p className="mt-2 text-xs text-gray-700">Matches your subject</p>}

            {unavailable && <p className="mt-2 text-sm text-gray-700">Not available at {busyAt || 'this time'} on this date</p>}
        </div>
    );
}

export default function Book({ tutors = [], students = [], onlinePaymentsEnabled = false, standardRates = null, prefill = null, childId = null }) {
    // "Book again" wins over a saved draft; otherwise pick up where the parent left off.
    const [draft] = useState(() => (prefill ? null : readDraft(students, tutors)));
    const [restored, setRestored] = useState(Boolean(draft));
    const [kind, setKind] = useState(prefill ? kindOf(prefill.subject) : draft ? draft.kind : 'academic');
    const [length, setLength] = useState(prefill ? String(prefill.hours) : draft ? draft.length : '1');
    useEffect(() => { if (kind === 'art') setLength('2'); }, [kind]);
    const [fee, setFee] = useState(null);
    const [busy, setBusy] = useState([]);
    const [viewing, setViewing] = useState(null); // the tutor whose profile pop-up is open

    const defaultChild = childId ? String(childId) : (students.length === 1 ? String(students[0].id) : '');
    const { data, setData, post, errors, processing } = useForm(prefill ? {
        student_profile_id: String(prefill.student_profile_id),
        tutor_id: String(prefill.tutor_id),
        subject: prefill.subject,
        session_type: prefill.session_type,
        location_type: prefill.location_type,
        session_date: '',
        start_time: prefill.start_time,
        end_time: '',
    } : {
        student_profile_id: childId ? String(childId) : (draft?.data.student_profile_id || defaultChild),
        tutor_id: draft?.data.tutor_id || '',
        subject: draft?.data.subject || '',
        session_type: draft?.data.session_type || '1on1',
        location_type: draft?.data.location_type || 'onsite',
        session_date: draft?.data.session_date || '',
        start_time: draft?.data.start_time || '',
        end_time: '',
    });

    // Save as the parent goes.
    useEffect(() => {
        const picked = {};
        DRAFT_FIELDS.forEach((key) => { picked[key] = String(data[key] ?? ''); });
        writeDraft({ kind, length, data: picked });
    }, [kind, length, ...DRAFT_FIELDS.map((key) => data[key])]);

    const startOver = () => {
        clearDraft();
        setRestored(false);
        setKind('academic');
        setLength('1');
        setData({
            student_profile_id: defaultChild,
            tutor_id: '',
            subject: '',
            session_type: '1on1',
            location_type: 'onsite',
            session_date: '',
            start_time: '',
            end_time: '',
        });
    };

    // The rate table opens on the place the parent picked, and follows it when it changes.
    const [rateTab, setRateTab] = useState(data.location_type || 'onsite');
    useEffect(() => { setRateTab(data.location_type || 'onsite'); }, [data.location_type]);

    const sessionHours = kind === 'art' ? 2 : Number(length) || 1;
    const startChoices = START_HOURS.filter((time) => Number(time.slice(0, 2)) * 60 + sessionHours * 60 <= LAST_END);
    useEffect(() => {
        if (data.start_time && START_HOURS.includes(data.start_time) && !startChoices.includes(data.start_time)) {
            setData('start_time', '');
        }
    }, [sessionHours]);

    const kindDef = KINDS.find((item) => item.key === kind);
    const student = students.find((item) => String(item.id) === String(data.student_profile_id)) || null;
    const lilyOnly = Boolean((tutors.find((x) => String(x.id) === String(data.tutor_id)) || {}).rates?.online_only);
    const endTime = addHours(data.start_time, lilyOnly ? 10 : Number(length));
    const subjectChoices = kind === 'art' ? ART_SUBJECTS : ACADEMIC_SUBJECTS;
    const subjectKey = (data.subject || '').toLowerCase();

    const eligible = tutors
        .filter((tutor) => (tutor.categories || []).includes(kindDef.category))
        .filter((tutor) => subjectKey.trim() === '' || (tutor.subjects || []).some((s) => String(s).trim().toLowerCase() === subjectKey.trim()))
        .map((tutor) => ({
            ...tutor,
            match: subjectKey !== '' && (tutor.subjects || []).some((subject) => {
                const name = subject.toLowerCase();
                return name.includes(subjectKey) || subjectKey.includes(name);
            }),
        }))
        .sort((a, b) => Number(b.match) - Number(a.match));

    const offIds = eligible.filter((tutor) => !(tutor.subjects || []).some((s) => String(s).trim().toLowerCase() === subjectKey.trim())).map((tutor) => Number(tutor.id));
    const selectedTutor = eligible.find((tutor) => String(tutor.id) === String(data.tutor_id)) || null;
    const progRates = selectedTutor && selectedTutor.rates && selectedTutor.rates.program ? selectedTutor.rates.program : null;
    const onlyOnline = Boolean(selectedTutor && selectedTutor.rates && selectedTutor.rates.online_only);
    const progPick = progRates ? (progRates[data.subject] || Object.values(progRates)[0]) : null;
    useEffect(() => {
        if (onlyOnline && data.location_type !== 'online') setData('location_type', 'online');
    }, [onlyOnline]);
    // Available tutors first; tutors who are busy or off at the picked time go last.
    const isUnavailable = (tutor) => busy.includes(Number(tutor.id));
    const orderedTutors = [...eligible.filter((tutor) => !isUnavailable(tutor)), ...eligible.filter(isUnavailable)];
    const tutorBusy = Boolean(data.tutor_id) && busy.includes(Number(data.tutor_id));
    const tutorOff = Boolean(data.tutor_id) && subjectKey !== '' && offIds.includes(Number(data.tutor_id));
    // What still has to be done before the booking can be sent, in form order.
    const missing = [
        !data.student_profile_id && 'a child',
        !data.subject && 'a subject',
        !data.session_date && 'a date',
        !data.start_time && 'a time',
        !data.tutor_id && 'a tutor',
    ].filter(Boolean);
    const blocker = missing.length > 0
        ? 'To continue, choose ' + (missing.length === 1 ? missing[0] : missing.slice(0, -1).join(', ') + ' and ' + missing[missing.length - 1]) + '.'
        : tutorBusy
            ? 'This tutor is not free at that time. Pick another time or tutor.'
            : tutorOff
                ? 'This tutor does not teach ' + data.subject + '. Pick another tutor.'
                : '';
    const ready = blocker === '';

    // Prices from the live rate card (Admin > Rates), not typed into this page.
    const homeMin = standardRates ? Number(standardRates.home_minimum_per_hour) : null;
    const artPrice = (name) => (standardRates?.arts ? Number(standardRates.arts[name]) : null);
    const cores = (standardRates?.core_subjects || ['math', 'science', 'english']).map((c) => String(c).toLowerCase());
    const isCore = (subject) => cores.some((core) => subject.toLowerCase().startsWith(core));
    const coreLabel = ACADEMIC_SUBJECTS.filter(isCore).join(', ');
    const regularLabel = 'Other subjects';
    const homeText = kind === 'art'
        ? (() => {
            const subject = String(data.subject).toLowerCase();
            const draw = artPrice('drawing');
            const paint = artPrice('painting');
            if (subject === 'drawing' && draw) return 'Tutor travels to you · Drawing ' + money(draw) + '/session + fare';
            if (subject === 'painting' && paint) return 'Tutor travels to you · Painting ' + money(paint) + '/session + fare';
            return draw && paint ? 'Tutor travels to you · Drawing ' + money(draw) + ' / Painting ' + money(paint) + ' per session + fare' : 'Tutor travels to you, plus fare';
        })()
        : 'Tutor travels to you' + (homeMin ? ' · min ' + money(homeMin) + '/hr' : '') + ' + fare';

    const feeNote = kind === 'art'
        ? 'Flat price per session (about 2 hours), per child.'
        : data.location_type === 'home'
            ? 'Plus transportation fare, confirmed with you before the session.'
            : '';

    useEffect(() => {
        setData('end_time', endTime);
    }, [endTime]);

    useEffect(() => {
        if (!data.student_profile_id || !data.subject || !data.start_time || !endTime) {
            setFee(null);
            return undefined;
        }

        const params = new URLSearchParams({
            student_profile_id: data.student_profile_id,
            subject: data.subject,
            location_type: data.location_type,
            start_time: data.start_time,
            end_time: endTime,
        });

        let cancelled = false;

        fetch(route('parent.booking.rate') + '?' + params.toString() + (data.tutor_id ? '&tutor_id=' + data.tutor_id : ''), {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (!cancelled) setFee(json ? json.rate : null);
            })
            .catch(() => {
                if (!cancelled) setFee(null);
            });

        return () => {
            cancelled = true;
        };
    }, [data.student_profile_id, data.subject, data.location_type, data.start_time, endTime, data.tutor_id]);

    useEffect(() => {
        if (!data.session_date || !data.start_time || !endTime) {
            setBusy([]);
            return undefined;
        }

        const params = new URLSearchParams({
            session_date: data.session_date,
            start_time: data.start_time,
            end_time: endTime,
        });

        let cancelled = false;

        fetch(route('parent.booking.availability') + '?' + params.toString(), {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                if (!cancelled) setBusy(json ? json.unavailable : []);
            })
            .catch(() => {
                if (!cancelled) setBusy([]);
            });

        return () => {
            cancelled = true;
        };
    }, [data.session_date, data.start_time, endTime]);

    const chooseKind = (key) => {
        setKind(key);
        setData({
            ...data,
            subject: key === 'special' ? 'Special Teaching' : '',
            session_type: '1on1',
            tutor_id: '',
        });
    };

    const submit = (event) => {
        event.preventDefault();
        post(route('parent.booking.store'), { onSuccess: clearDraft });
    };
    const choice = (active) => 'rounded-2xl border-[1.5px] px-4 py-3 text-left transition ' + (active ? 'border-[#006B6B] bg-[#EAF1D1] ring-2 ring-[#006B6B]/30' : 'border-black bg-white hover:bg-[#FBF4DC]');

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Book a session</h1>
                    <p className="text-gray-800">Your tutor&rsquo;s rate is applied automatically, so there are no surprises at checkout.</p>
                </div>
            }
        >
            <Head title="Book a Session" />

            <form onSubmit={submit} className="space-y-6 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {prefill && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-[1.5px] border-black bg-[#FDE08A] p-4">
                        <div className="flex items-start gap-3">
                            <Icon name="refresh" className="mt-0.5 h-5 w-5 shrink-0" />
                            <div>
                                <p className="font-semibold">Filled in from your last booking</p>
                                <p className="text-sm">
                                    {prefill.subject}{prefill.tutor_name ? ' with ' + teacherName(prefill.tutor_name) : ''}. Pick a new date to continue. You can still change anything.
                                </p>
                            </div>
                        </div>
                        <Button variant="secondary" size="sm" href={route('parent.booking.create')} onClick={clearDraft}>Clear and start over</Button>
                    </div>
                )}
                {restored && !prefill && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#006B6B]/30 bg-[#EAF1D1] px-4 py-3">
                        <p className="flex items-start gap-2 text-sm">
                            <Icon name="refresh" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B6B]" />
                            <span><b>We kept what you picked earlier.</b> Carry on, or clear the form.</span>
                        </p>
                        <Button variant="secondary" size="sm" onClick={startOver}>Clear and start over</Button>
                    </div>
                )}
                {students.length === 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-4">
                        <p className="flex items-center gap-2"><Icon name="child" className="h-5 w-5 text-[#006B6B]" /> You have no children on your account yet.</p>
                        <Button size="sm" icon="plus" href={route('parent.children.index')}>Add a child first</Button>
                    </div>
                )}

                <Section number="1" title="What kind of session?">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                        {KINDS.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                aria-pressed={kind === item.key ? 'true' : 'false'}
                                onClick={() => chooseKind(item.key)}
                                className={choice(kind === item.key) + ' flex items-center gap-3 sm:flex-col sm:py-5 sm:text-center'}
                            >
                                <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-full ' + (kind === item.key ? 'bg-[#006B6B] text-white' : 'bg-[#B3DFDF] text-[#006B6B]')}>
                                    <Icon name={item.icon} className="h-6 w-6" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block font-display text-lg font-bold">{item.label}</span>
                                    <span className="block text-sm text-gray-700">{item.hint}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </Section>

                <Section number="2" title="Details">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label className="block">
                                <Label>Child</Label>
                                <select className={FIELD} value={data.student_profile_id} onChange={(e) => setData('student_profile_id', e.target.value)}>
                                    <option value="">Select a child</option>
                                    {students.map((item) => (
                                        <option key={item.id} value={item.id}>{item.student_name}</option>
                                    ))}
                                </select>
                            </label>
                            <FieldError message={errors.student_profile_id} />
                        </div>

                        <div>
                            <Label>Grade level</Label>
                            <div className={FIELD + ' bg-white/60 text-gray-700'}>{student ? student.grade_level : '-'}</div>
                        </div>

                        <div>
                            {kind === 'special' ? (
                                <>
                                    <Label>Subject</Label>
                                    <div className={FIELD + ' bg-white/60 text-gray-700'}>Special Teaching</div>
                                </>
                            ) : (
                                <label className="block">
                                    <Label>Subject</Label>
                                    <select className={FIELD} value={data.subject} onChange={(e) => setData('subject', e.target.value)}>
                                        <option value="">Select a subject</option>
                                        {subjectChoices.map((name) => (
                                            <option key={name} value={name}>{name}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <FieldError message={errors.subject} />
                        </div>

                        <label className="block">
                            <Label>Session length</Label>
                            {lilyOnly && <div className={FIELD}>10 hours (full program)</div>}
                            <select className={FIELD + (lilyOnly ? ' hidden' : '')} value={length} onChange={(e) => setLength(e.target.value)}>
                                {(kind === 'art' ? [{ value: '2', label: '2 hours (fixed)' }] : LENGTHS.some((item) => item.value === length) ? LENGTHS : [...LENGTHS, { value: length, label: length + ' hours' }]).map((item) => (
                                    <option key={item.value} value={item.value}>{item.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {kind === 'art' && (
                        <div className="mt-6">
                            <Label>Lesson format</Label>
                            <div className="mt-1 flex flex-wrap gap-3">
                                {[{ key: '1on1', label: '1-on-1' }, { key: 'class', label: 'Class' }].map((option) => (
                                    <button
                                        key={option.key}
                                        type="button"
                                        aria-pressed={data.session_type === option.key ? 'true' : 'false'}
                                        onClick={() => setData('session_type', option.key)}
                                        className={'min-h-[42px] rounded-full border-[1.5px] px-6 py-2 font-semibold ' + (data.session_type === option.key ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-[#FBF4DC]')}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                            <FieldError message={errors.session_type} />
                        </div>
                    )}

                    <div className="mt-6">
                        <Label>Session location</Label>
                        <div className={'mt-1 grid gap-3 ' + (kind === 'academic' ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2') + (onlyOnline ? ' sm:!grid-cols-1' : '')}>
                            {[
                                { key: 'onsite', title: 'On-site', text: STUDIO, icon: 'home' },
                                { key: 'home', title: 'Home based', text: homeText, icon: 'pin' },
                                ...(kind === 'academic' ? [
                                    { key: 'online', title: 'Online class', text: PESO + '50 less than 1-on-1', icon: 'users' },
                                    { key: 'online_1on1', title: 'Online 1-on-1', text: 'Same as the tutor grade rate', icon: 'video' },
                                ] : []),
                            ].filter((option) => !onlyOnline || option.key === 'online').map((option) => (onlyOnline && progPick ? { ...option, text: money(progPick.price) + ' per ' + progPick.hours + '-hour program' } : option)).map((option) => (
                                <button
                                    key={option.key}
                                    type="button"
                                    aria-pressed={data.location_type === option.key ? 'true' : 'false'}
                                    onClick={() => setData('location_type', option.key)}
                                    className={choice(data.location_type === option.key) + ' flex items-start gap-3'}
                                >
                                    <Icon name={option.icon} className={'mt-0.5 h-5 w-5 shrink-0 ' + (data.location_type === option.key ? 'text-[#006B6B]' : 'text-gray-600')} />
                                    <span className="min-w-0">
                                        <span className="block font-semibold">{option.title}</span>
                                        <span className="block text-sm text-gray-700">{option.text}</span>
                                    </span>
                                </button>
                            ))}
                        </div>
                        <FieldError message={errors.location_type} />
                    </div>
                </Section>


                <Section number="3" title="Preferred date and time">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <div>
                            <label htmlFor="session-date" className="block font-semibold">Date</label>
                            <DatePickerField
                                id="session-date"
                                value={data.session_date}
                                min={todayIso()}
                                highlight={Boolean(prefill)}
                                onChange={(iso) => setData('session_date', iso)}
                            />
                            {prefill && !data.session_date && <p className="mt-1 text-sm font-semibold text-[#004d4d]">Pick a new date for this session</p>}
                            <FieldError message={errors.session_date} />
                        </div>
                        <div>
                            <label htmlFor="session-time" className="block font-semibold">Time slot</label>
                            <TimePickerField
                                id="session-time"
                                value={data.start_time}
                                choices={startChoices}
                                hours={sessionHours}
                                onChange={(time) => setData('start_time', time)}
                            />
                            {endTime && <p className="mt-1 text-sm text-gray-800">Ends at {fmtTime(endTime)}</p>}
                            <FieldError message={errors.start_time || errors.end_time} />
                        </div>
                    </div>
                </Section>

                <Section number="4" title="Choose a tutor">
                    {eligible.length === 0 ? (
                        <p className="text-gray-800">No tutor teaches this subject yet.</p>
                    ) : (
                        <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3 pt-1">
                            {orderedTutors.map((tutor) => (
                                <TutorCard
                                    key={tutor.id}
                                    tutor={tutor}
                                    selected={String(data.tutor_id) === String(tutor.id)}
                                    unavailable={busy.includes(Number(tutor.id))}
                                    busyAt={fmtTime(data.start_time)}
                                    onSelect={() => setData('tutor_id', String(tutor.id))}
                                    onView={() => setViewing(tutor)}
                                />
                            ))}
                        </div>
                    )}
                    <FieldError message={errors.tutor_id} />
                    <TutorProfileModal
                        profileId={viewing?.profile_id}
                        onClose={() => setViewing(null)}
                        chosen={Boolean(viewing) && String(data.tutor_id) === String(viewing.id)}
                        chooseDisabled={Boolean(viewing) && busy.includes(Number(viewing.id))}
                        onChoose={() => { setData('tutor_id', String(viewing.id)); setViewing(null); }}
                    />
                </Section>

                <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] p-4 sm:p-6">
                    <h3 className="mb-3 font-display text-xl font-bold sm:text-2xl">Summary</h3>
                    <div className="space-y-2 rounded-2xl border border-black/30 bg-white p-4 sm:text-lg">
                        <Row label="Tutor" value={selectedTutor ? teacherName(selectedTutor.name) : '-'} />
                        <Row
                            label="Session"
                            value={data.session_date && data.start_time ? fmtDay(data.session_date) + ' · ' + fmtTime(data.start_time) + ' – ' + fmtTime(endTime) : '-'}
                        />
                        <Row label="Subject" value={data.subject || '-'} />
                        <hr className="border-black/30" />
                        <Row label={<span className="font-semibold text-gray-900">Session fee</span>} value={<span className="font-display text-xl font-bold">{fee !== null ? moneyExact(fee) : '-'}</span>} />
                    </div>

                    {feeNote && <p className="mt-3 text-sm text-gray-800">{feeNote}</p>}
                {selectedTutor && standardRates && (() => {
                    const taught = (selectedTutor.subjects || []).map((s) => String(s).toLowerCase());
                    const teaches = (word) => taught.some((s) => s.includes(word));
                    const academic = taught.some((s) => !/draw|paint|mural|special|art/.test(s));
                    const custom = selectedTutor.rates || {};
                    if (custom.program) {
                        return (
                            <div className="mt-4 rounded-2xl border border-black bg-[#EAF1D1] p-4 text-sm">
                                <div className="mb-2 font-display text-lg font-bold">Rates for {teacherName(selectedTutor.name)}</div>
                                {Object.entries(custom.program).map(([name, p]) => (
                                    <div key={name} className="flex justify-between border-t border-black/30 py-1">
                                        <span>{name}</span>
                                        <span>{'\u20B1'}{Number(p.price).toLocaleString('en-PH')} per {p.hours}-hour program &middot; Online</span>
                                    </div>
                                ))}
                            </div>
                        );
                    }
                    const std = standardRates;
                    const peso = '\u20B1';
                    const row = (band, key) => {
                        const own = custom.bands && custom.bands[band.min] ? custom.bands[band.min][key] : undefined;
                        return own !== undefined && own !== null ? own : band[key];
                    };
                    const special = custom.special !== undefined && custom.special !== null ? custom.special : std.special_teaching_per_session;
                    const home = custom.home !== undefined && custom.home !== null ? custom.home : std.home_minimum_per_hour;
                    return (
                        <div className="mt-4 rounded-2xl border border-black bg-[#EAF1D1] p-4 text-sm">
                            <div className="mb-2 font-display text-lg font-bold">Rates for {teacherName(selectedTutor.name)}</div>
                            {academic && (() => {
                                const grade = student ? (Number((String(student.grade_level).match(/\d+/) || [])[0]) || 1) : null;
                                const childBand = grade === null ? null : (std.bands.find((band) => grade >= band.min && grade <= band.max) || (grade < std.bands[0].min ? std.bands[0] : std.bands[std.bands.length - 1]));
                                const cores = std.core_subjects || ['math', 'science', 'english'];
                                const pickedKey = data.subject ? (cores.some((core) => data.subject.toLowerCase().startsWith(core)) ? 'core' : 'regular') : null;
                                const priceAt = (band, key, place) => {
                                    const base = Number(row(band, key));
                                    if (place === 'online') return Math.max(base - 50, 0);
                                    if (place === 'home') return Math.max(base, Number(home));
                                    return base;
                                };
                                const price = (band, key) => priceAt(band, key, rateTab);
                                const yourRate = childBand && pickedKey ? priceAt(childBand, pickedKey, data.location_type) : null;
                                return (
                                    <div className="border-t border-black/30 pt-3">
                                        {yourRate !== null && (
                                            <p className="mb-3 rounded-xl border border-[#8FB27A] bg-white px-3 py-2 text-base">
                                                Your pick: {student.student_name} &middot; {student.grade_level} &middot; {data.subject} &middot; {PLACES.find((p) => p.key === data.location_type).label}{' '}
                                                <span className="font-bold text-[#006B6B]">{peso}{yourRate}/hr</span>
                                            </p>
                                        )}
                                        <div role="tablist" aria-label="Rates by place" className="mb-3 flex flex-wrap gap-2">
                                            {PLACES.map((place) => (
                                                <button
                                                    key={place.key}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={rateTab === place.key ? 'true' : 'false'}
                                                    onClick={() => setRateTab(place.key)}
                                                    className={'rounded-full border px-3 py-1 text-sm ' + (rateTab === place.key ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-white/70')}
                                                >
                                                    <span className="inline-flex items-center gap-1">{place.label}{place.key === data.location_type && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.6} />}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div role="tabpanel">
                                            <div className="grid grid-cols-3 gap-2 px-2 pb-1 text-xs font-semibold text-gray-700">
                                                <span>Grade</span>
                                                <span className="text-right">{regularLabel}</span>
                                                <span className="text-right">{coreLabel}</span>
                                            </div>
                                            {std.bands.map((band) => {
                                                const mine = childBand && band.min === childBand.min;
                                                const cell = (key) => {
                                                    const hit = mine && key === pickedKey && rateTab === data.location_type;
                                                    return <span className={'text-right ' + (hit ? 'font-bold text-[#006B6B]' : '')}>{peso}{price(band, key)}/hr</span>;
                                                };
                                                return (
                                                    <div key={band.min} className={'grid grid-cols-3 gap-2 border-t border-black/20 px-2 py-1.5 ' + (mine ? 'rounded-lg bg-white font-semibold' : '')}>
                                                        <span>Grades {band.min}&ndash;{band.max}{mine && student ? ' \u00B7 ' + student.student_name : ''}</span>
                                                        {cell('regular')}
                                                        {cell('core')}
                                                    </div>
                                                );
                                            })}
                                            <p className="mt-1 px-2 text-xs text-gray-700">{PLACES.find((p) => p.key === rateTab).note.replace('{home}', peso + home)}</p>
                                        </div>
                                    </div>
                                );
                            })()}
                            {teaches('special') && <div className="flex justify-between border-t border-black/30 py-1"><span>Special Teaching</span><span>{peso}{special}/session</span></div>}
                            {teaches('draw') && <div className="flex justify-between border-t border-black/30 py-1"><span>Drawing</span><span>{peso}{std.arts.drawing}/session</span></div>}
                            {teaches('paint') && <div className="flex justify-between border-t border-black/30 py-1"><span>Painting</span><span>{peso}{std.arts.painting}/session</span></div>}
                        </div>
                    );
                })()}

                    <p className="mt-5 flex items-start gap-2 text-sm text-gray-800 sm:text-base">
                        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0" /> {RESERVE_NOTE}
                    </p>

                    <Button
                        type="submit"
                        size="lg"
                        icon={onlinePaymentsEnabled ? 'card' : 'calendarPlus'}
                        disabled={!ready}
                        busy={processing}
                        busyLabel="Booking..."
                        className="mt-4 w-full"
                    >
                        {onlinePaymentsEnabled ? 'Book and continue to payment' : 'Book this session'}
                    </Button>
                    {blocker && !processing && (
                        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-sm text-gray-800" aria-live="polite">
                            <Icon name="info" className="h-4 w-4 shrink-0 text-[#006B6B]" /> {blocker}
                        </p>
                    )}
                </section>
            </form>
        </AuthenticatedLayout>
    );
}