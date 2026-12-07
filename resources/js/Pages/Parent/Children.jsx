import { teacherName } from '@/utils/teacherName';
import { confirmAction } from '@/Components/ConfirmDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { fmtTime } from '@/utils/format';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const DOT = ' · ';
const FIELD = 'mt-1 block w-full rounded-2xl border-[1.5px] border-black bg-white px-4 py-2.5 text-base focus:border-[#006B6B] focus:ring-[#006B6B]';
const LABEL = 'text-xs font-bold uppercase tracking-wider';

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
    const day = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return day + DOT + fmtTime(next.start) + DOT + next.subject;
}

// The fields shared by "Add a child" and "Edit": name, grade, birthday, notes for tutors.
function ChildFields({ form, setForm, errors, grades, childName }) {
    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                    <span className="text-sm font-semibold">Child&rsquo;s name</span>
                    <input className={FIELD} value={form.student_name} onChange={set('student_name')} autoComplete="off" />
                    {errors.student_name && <span className="mt-1 block text-sm text-red-700">{errors.student_name}</span>}
                </label>
                <label className="block">
                    <span className="text-sm font-semibold">Grade level</span>
                    <select className={FIELD} value={form.grade_level} onChange={set('grade_level')}>
                        <option value="">Select a grade</option>
                        {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    {errors.grade_level && <span className="mt-1 block text-sm text-red-700">{errors.grade_level}</span>}
                </label>
            </div>
            <label className="block">
                <span className="text-sm font-semibold">Birthday</span> <span className="text-sm text-gray-600">Optional &middot; used to show their age</span>
                <input type="date" max={todayIso()} className={FIELD} value={form.birthdate} onChange={set('birthdate')} />
                {errors.birthdate && <span className="mt-1 block text-sm text-red-700">{errors.birthdate}</span>}
            </label>
            <label className="block">
                <span className="text-sm font-semibold">Notes for tutors</span>{' '}
                <span className="text-sm text-gray-600">Optional &middot; only {childName ? childName + '’s' : 'their'} tutors can see this</span>
                <textarea
                    rows={3}
                    maxLength={500}
                    className={FIELD}
                    value={form.notes}
                    onChange={set('notes')}
                    placeholder="Learning needs, allergies, what helps them focus"
                />
                {errors.notes && <span className="mt-1 block text-sm text-red-700">{errors.notes}</span>}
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

function Avatar({ name, className = 'h-14 w-14 text-2xl' }) {
    return (
        <span className={'flex shrink-0 items-center justify-center rounded-2xl bg-[#006B6B] font-display font-bold text-white ' + className}>
            {String(name || '?').charAt(0).toUpperCase()}
        </span>
    );
}

// One pop-up for adding a child (child = null) or editing one.
function ChildModal({ child, grades, onClose }) {
    const [form, setForm] = useState(blank(child));
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const [removing, setRemoving] = useState(false);
    const editing = Boolean(child);
    const changed = JSON.stringify(form) !== JSON.stringify(blank(child));

    const close = async () => {
        if (changed && !(await confirmAction({
            title: 'Discard your changes?',
            message: editing ? 'Your edits for ' + child.student_name + ' will not be saved.' : 'What you typed for this child will not be saved.',
            confirmLabel: 'Yes, discard',
            cancelLabel: 'Keep editing',
            danger: true,
        }))) return;
        onClose();
    };

    const save = (e) => {
        e.preventDefault();
        setBusy(true);
        const options = { preserveScroll: true, onSuccess: onClose, onError: setErrors, onFinish: () => setBusy(false) };
        if (editing) router.patch(route('parent.children.update', child.id), form, options);
        else router.post(route('parent.children.store'), form, options);
    };

    const remove = async () => {
        const yes = await confirmAction({
            title: 'Remove ' + child.student_name + '?',
            message: 'Their details will be deleted. This can’t be undone.',
            confirmLabel: 'Yes, remove',
            cancelLabel: 'Keep',
            danger: true,
        });
        if (!yes) return;
        setRemoving(true);
        router.delete(route('parent.children.destroy', child.id), { preserveScroll: true, onSuccess: onClose, onFinish: () => setRemoving(false) });
    };

    return (
        <Modal show onClose={close} maxWidth="lg">
            <form onSubmit={save}>
                <div className="flex items-center justify-between gap-3 border-b border-black/15 bg-[#B3DFDF] px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        {editing ? <Avatar name={child.student_name} className="h-11 w-11 text-xl" /> : (
                            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#006B6B]"><Icon name="child" className="h-6 w-6" /></span>
                        )}
                        <div className="min-w-0">
                            <h3 className="truncate font-display text-xl font-bold sm:text-2xl">{editing ? 'Edit ' + child.student_name : 'Add a child'}</h3>
                            <p className="text-sm text-gray-700">{editing ? 'Changes apply to future bookings.' : 'Tutors use the grade to plan each lesson.'}</p>
                        </div>
                    </div>
                    <button type="button" onClick={close} aria-label="Close" className="-mr-1 rounded-full p-2 hover:bg-black/5">
                        <Icon name="close" className="h-5 w-5" strokeWidth={2} />
                    </button>
                </div>
                <div className="px-5 py-5 sm:px-6">
                    <ChildFields form={form} setForm={setForm} errors={errors} grades={grades} childName={child?.student_name} />
                    <div className="mt-6 flex flex-col-reverse gap-3 border-t border-black/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            {editing && (child.sessions_count > 0 ? (
                                <span className="text-sm text-gray-600">{child.student_name} has booked sessions, so they can&rsquo;t be removed.</span>
                            ) : (
                                <Button variant="dangerOutline" size="sm" icon="trash" busy={removing} busyLabel="Removing..." onClick={remove}>Remove</Button>
                            ))}
                        </div>
                        <div className="flex flex-col-reverse gap-3 sm:flex-row">
                            <Button variant="secondary" onClick={close}>Cancel</Button>
                            <Button type="submit" icon={editing ? 'check' : 'plus'} busy={busy} busyLabel="Saving...">{editing ? 'Save changes' : 'Add child'}</Button>
                        </div>
                    </div>
                </div>
            </form>
        </Modal>
    );
}

function ChildCard({ child, wide, onEdit }) {
    const age = child.age !== null && child.age !== undefined ? DOT + child.age + (child.age === 1 ? ' year old' : ' years old') : '';

    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-center gap-4 bg-[#B3DFDF] px-4 py-4 sm:px-6">
                <Avatar name={child.student_name} />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-2xl font-bold">{child.student_name}</h2>
                    <p className="text-gray-800">{readable(child.grade_level)}{age}</p>
                </div>
                <Button variant="secondary" size="sm" icon="edit" onClick={onEdit}>Edit</Button>
            </div>

            <div className="space-y-4 px-4 py-5 sm:px-6">
                <div className={'grid gap-4 ' + (wide ? 'md:grid-cols-2' : '')}>
                    <div className="rounded-2xl border border-[#d9c27a] bg-[#FFF8DC] px-4 py-3">
                        <div className={LABEL + ' text-[#6B4E00]'}>Notes for tutors</div>
                        {child.notes ? (
                            <p className="mt-1 whitespace-pre-line leading-relaxed">{child.notes}</p>
                        ) : (
                            <p className="mt-1 text-gray-700">
                                No notes yet.{' '}
                                <button type="button" onClick={onEdit} className="font-semibold text-[#006B6B] underline">Add anything tutors should know</button>
                            </p>
                        )}
                    </div>

                    <div className="rounded-2xl border border-[#8FB27A] bg-[#F4F8EC] px-4 py-3">
                        <div className={LABEL + ' text-[#006B6B]'}>Tutors</div>
                        {child.tutors.length > 0 ? (
                            <ul className="mt-1.5 flex flex-wrap gap-2">
                                {child.tutors.map((t) => (
                                    <li key={t.name} className="rounded-full border border-[#8FB27A] bg-white px-3 py-1 text-sm">
                                        {t.name ? teacherName(t.name) : 'Tutor'}{DOT}{t.subjects.join(', ')}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-1 text-gray-700">No tutor yet. Book a session to get started.</p>
                        )}
                        {child.next && (
                            <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-800">
                                <Icon name="calendar" className="h-4 w-4 text-[#006B6B]" /> Next: {nextText(child.next)}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-black/10 pt-4">
                    <Button icon="calendarPlus" href={route('parent.booking.create', { child: child.id })}>Book for {child.student_name}</Button>
                    <Button variant="secondary" icon="trend" href={route('parent.progress.index', { student: child.id })}>View progress</Button>
                </div>
            </div>
        </section>
    );
}

export default function Children({ children = [], grades = [] }) {
    const [editing, setEditing] = useState(null);
    const [adding, setAdding] = useState(false);
    const { errors = {} } = usePage().props;
    const single = children.length === 1;

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="font-display text-2xl font-bold text-gray-900">My Children</h1>
                        <p className="text-gray-800">Your children&rsquo;s details help tutors prepare for each session.</p>
                    </div>
                    <Button icon="plus" onClick={() => setAdding(true)}>Add a child</Button>
                </div>
            }
        >
            <Head title="My Children" />
            <div className="space-y-6 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {errors.child && (
                    <p role="alert" className="flex items-start gap-2 rounded-2xl border-[1.5px] border-[#B03030] bg-[#FBE3E3] px-4 py-3 text-[#6B1B1B]">
                        <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0" /> {errors.child}
                    </p>
                )}

                {children.length === 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-5 sm:p-6">
                        <div className="flex items-center gap-4">
                            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#006B6B]"><Icon name="child" className="h-7 w-7" /></span>
                            <div>
                                <h2 className="font-display text-xl font-bold">Add your first child</h2>
                                <p className="text-gray-800">Add your child&rsquo;s name and grade to book a session.</p>
                            </div>
                        </div>
                        <Button icon="plus" onClick={() => setAdding(true)}>Add a child</Button>
                    </div>
                )}

                <div className={'grid items-start gap-5 ' + (single ? '' : 'lg:grid-cols-2')}>
                    {children.map((c) => (
                        <ChildCard key={c.id} child={c} wide={single} onEdit={() => setEditing(c)} />
                    ))}
                </div>
            </div>
            {adding && <ChildModal grades={grades} onClose={() => setAdding(false)} />}
            {editing && <ChildModal key={editing.id} child={editing} grades={grades} onClose={() => setEditing(null)} />}
        </AuthenticatedLayout>
    );
}
