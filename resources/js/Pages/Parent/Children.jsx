import { teacherName } from '@/utils/teacherName';
import { confirmAction } from '@/Components/ConfirmDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' · ';
const FIELD = 'mt-1 block w-full rounded-2xl border border-black bg-white px-4 py-2.5 text-base focus:border-[#006B6B] focus:ring-[#006B6B]';
const LABEL = 'text-sm font-bold uppercase tracking-wide';

function readable(grade) {
    const g = String(grade || '').trim();
    return /^\d+$/.test(g) ? 'Grade ' + g : g;
}

function todayIso() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function nextText(next) {
    const [y, m, d] = next.date.split('-').map(Number);
    const [h, min] = next.start.split(':').map(Number);
    const day = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const time = (h % 12 === 0 ? 12 : h % 12) + ':' + String(min).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM');
    return day + DOT + time + DOT + next.subject;
}

// The fields shared by "Add a child" and "Edit": name, grade, birthday, notes for tutors.
function ChildFields({ form, setForm, errors, grades, childName }) {
    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                    <span>Child&rsquo;s name</span>
                    <input className={FIELD} value={form.student_name} onChange={set('student_name')} />
                    {errors.student_name && <span className="text-sm text-red-700">{errors.student_name}</span>}
                </label>
                <label className="block">
                    <span>Grade level</span>
                    <select className={FIELD} value={form.grade_level} onChange={set('grade_level')}>
                        <option value="">Select a grade</option>
                        {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    {errors.grade_level && <span className="text-sm text-red-700">{errors.grade_level}</span>}
                </label>
            </div>
            <label className="block">
                <span>Birthday</span> <span className="text-sm text-gray-600">Optional &middot; used to show their age</span>
                <input type="date" max={todayIso()} className={FIELD} value={form.birthdate} onChange={set('birthdate')} />
                {errors.birthdate && <span className="text-sm text-red-700">{errors.birthdate}</span>}
            </label>
            <label className="block">
                <span>Notes for tutors</span>{' '}
                <span className="text-sm text-gray-600">Optional &middot; only {childName ? childName + '’s' : 'their'} tutors can see this</span>
                <textarea
                    rows={3}
                    maxLength={500}
                    className={FIELD}
                    value={form.notes}
                    onChange={set('notes')}
                    placeholder="Learning needs, allergies, what helps them focus"
                />
                {errors.notes && <span className="text-sm text-red-700">{errors.notes}</span>}
            </label>
        </div>
    );
}

function blank(child) {
    return {
        student_name: child ? child.student_name : '',
        grade_level: child ? readable(child.grade_level) : '',
        birthdate: child?.birthdate || '',
        notes: child?.notes || '',
    };
}

function AddChild({ grades, onClose }) {
    const [form, setForm] = useState(blank(null));
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const typed = Object.values(form).some((v) => v !== '');

    const close = async () => {
        if (typed && !(await confirmAction({
            title: 'Discard these details?',
            message: 'What you typed for this child will not be saved.',
            confirmLabel: 'Yes, discard',
            cancelLabel: 'Keep editing',
            danger: true,
        }))) return;
        onClose();
    };

    const save = (e) => {
        e.preventDefault();
        setBusy(true);
        router.post(route('parent.children.store'), form, { preserveScroll: true, onSuccess: onClose, onError: setErrors, onFinish: () => setBusy(false) });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={save} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-start justify-between">
                    <h3 className="text-2xl font-bold" style={FONT_HEAD}>Add a child</h3>
                    <button type="button" onClick={close} aria-label="Close" className="rounded-full px-2 text-2xl leading-none hover:bg-gray-100">&times;</button>
                </div>
                <ChildFields form={form} setForm={setForm} errors={errors} grades={grades} />
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={close} className="rounded-full border border-black bg-white px-5 py-2">Cancel</button>
                    <button type="submit" disabled={busy} className="rounded-full border border-[#006B6B] bg-[#006B6B] px-5 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Saving...' : 'Add child'}</button>
                </div>
            </form>
        </div>
    );
}

function RemoveChild({ child }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    if (!confirming) {
        return (
            <button type="button" onClick={() => setConfirming(true)} className="rounded-full border border-red-700 bg-white px-4 py-2 text-red-700 hover:bg-red-50">
                Remove
            </button>
        );
    }

    const remove = () => {
        setBusy(true);
        router.delete(route('parent.children.destroy', child.id), { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    return (
        <span className="flex flex-wrap items-center gap-2" role="group" aria-label={'Remove ' + child.student_name}>
            <span className="text-sm">Remove {child.student_name}? This can&rsquo;t be undone.</span>
            <button type="button" disabled={busy} onClick={remove} className="rounded-full border border-red-700 bg-red-700 px-4 py-1.5 text-white hover:bg-red-800 disabled:opacity-60">
                {busy ? 'Removing...' : 'Yes, remove'}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-black bg-white px-4 py-1.5">Keep</button>
        </span>
    );
}

function EditCard({ child, grades, onClose }) {
    const [form, setForm] = useState(blank(child));
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);

    const save = (e) => {
        e.preventDefault();
        setBusy(true);
        router.patch(route('parent.children.update', child.id), form, { preserveScroll: true, onSuccess: onClose, onError: setErrors, onFinish: () => setBusy(false) });
    };

    return (
        <form onSubmit={save} className="overflow-hidden rounded-3xl border-2 border-[#006B6B] bg-white">
            <div className="flex items-center gap-4 bg-[#B3DFDF] px-6 py-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#006B6B] text-2xl font-bold text-white">{String(child.student_name || '?').charAt(0).toUpperCase()}</span>
                <div>
                    <h2 className="text-2xl font-semibold" style={FONT_HEAD}>Editing {child.student_name}</h2>
                    <p className="text-gray-800">Changes apply to future bookings.</p>
                </div>
            </div>
            <div className="px-6 py-5">
                <ChildFields form={form} setForm={setForm} errors={errors} grades={grades} childName={child.student_name} />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
                    {child.sessions_count > 0 ? (
                        <span className="text-sm text-gray-600">{child.student_name} has booked sessions, so they can&rsquo;t be removed.</span>
                    ) : (
                        <RemoveChild child={child} />
                    )}
                    <span className="flex gap-2">
                        <button type="button" onClick={onClose} className="rounded-full border border-black bg-white px-5 py-2">Cancel</button>
                        <button type="submit" disabled={busy} className="rounded-full border border-[#006B6B] bg-[#006B6B] px-5 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
                    </span>
                </div>
            </div>
        </form>
    );
}

function ChildCard({ child, onEdit }) {
    const age = child.age !== null && child.age !== undefined ? DOT + child.age + (child.age === 1 ? ' year old' : ' years old') : '';

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex items-center gap-4 bg-[#B3DFDF] px-6 py-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#006B6B] text-2xl font-bold text-white">{String(child.student_name || '?').charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-3xl font-semibold" style={FONT_HEAD}>{child.student_name}</h2>
                    <p className="text-lg">{readable(child.grade_level)}{age}</p>
                </div>
                <button type="button" onClick={onEdit} className="rounded-full border border-black bg-white px-5 py-2 hover:bg-gray-50">Edit</button>
            </div>

            <div className="space-y-4 px-6 py-5">
                <div className="rounded-2xl border border-[#d9c27a] bg-[#FFF8DC] px-4 py-3">
                    <div className={LABEL + ' text-[#6B4E00]'}>Notes for tutors</div>
                    {child.notes ? (
                        <p className="mt-1 whitespace-pre-line text-lg leading-relaxed">{child.notes}</p>
                    ) : (
                        <p className="mt-1 text-gray-700">
                            No notes yet.{' '}
                            <button type="button" onClick={onEdit} className="font-semibold text-[#006B6B] underline">Add anything tutors should know</button>
                        </p>
                    )}
                </div>

                <div>
                    <div className={LABEL + ' text-[#006B6B]'}>Tutors</div>
                    {child.tutors.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-2">
                            {child.tutors.map((t) => (
                                <span key={t.name} className="rounded-full border border-[#8FB27A] bg-[#F4F8EC] px-3 py-1 text-sm">
                                    {t.name ? teacherName(t.name) : 'Tutor'}{DOT}{t.subjects.join(', ')}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-1 text-gray-700">No tutor yet. Book a session to get started.</p>
                    )}
                </div>

                {child.next && <p className="text-gray-800">Next: {nextText(child.next)}</p>}

                <div className="flex flex-wrap gap-2 border-t border-gray-200 pt-4">
                    <Link href={route('parent.booking.create', { child: child.id })} className="rounded-full bg-[#006B6B] px-5 py-2 font-semibold text-white hover:bg-[#005555]">
                        Book for {child.student_name}
                    </Link>
                    <Link href={route('parent.progress.index', { student: child.id })} className="rounded-full border border-black bg-white px-5 py-2 hover:bg-gray-50">
                        View progress
                    </Link>
                </div>
            </div>
        </section>
    );
}

export default function Children({ children = [], grades = [] }) {
    const [editingId, setEditingId] = useState(null);
    const [adding, setAdding] = useState(false);
    const { errors = {} } = usePage().props;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>My Child</h1>
                    <p className="text-lg text-gray-800">Your children&rsquo;s details help tutors prepare for each session.</p>
                </div>
            }
        >
            <Head title="My Child" />
            <div className="space-y-6 px-6 pb-12 pt-6 sm:px-8">
                <button type="button" onClick={() => setAdding(true)} className="rounded-full border-[1.5px] border-black bg-[#EAF1D1] px-5 py-2.5 hover:opacity-80">+ Add a child</button>

                {errors.child && <p role="alert" className="rounded-2xl border-[1.5px] border-[#B03030] bg-[#FBE3E3] px-4 py-3 text-[#6B1B1B]">{errors.child}</p>}

                {children.length === 0 && (
                    <div className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                        <h2 className="text-2xl" style={FONT_HEAD}>Add your first child</h2>
                        <p className="mt-1 text-gray-800">Add your child&rsquo;s name and grade to book a session. Tutors use their grade to plan the lesson.</p>
                    </div>
                )}

                <div className="grid items-start gap-5 lg:grid-cols-2">
                    {children.map((c) =>
                        c.id === editingId ? (
                            <EditCard key={c.id} child={c} grades={grades} onClose={() => setEditingId(null)} />
                        ) : (
                            <ChildCard key={c.id} child={c} onEdit={() => setEditingId(c.id)} />
                        ),
                    )}
                </div>
            </div>
            {adding && <AddChild grades={grades} onClose={() => setAdding(false)} />}
        </AuthenticatedLayout>
    );
}
