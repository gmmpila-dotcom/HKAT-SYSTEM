import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const FIELD = 'mt-1 block w-full rounded-2xl border-[1.5px] border-black bg-white px-4 py-3 text-base focus:border-black focus:ring-0';

function readable(grade) {
    const g = String(grade || '').trim();
    return /^\d+$/.test(g) ? 'Grade ' + g : g;
}

function ChildForm({ child, grades, onClose }) {
    const [name, setName] = useState(child ? child.student_name : '');
    const [grade, setGrade] = useState(child ? readable(child.grade_level) : '');
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const typed = name.trim() !== '' || grade !== '';

    const close = () => {
        if (typed && !child && !window.confirm("Discard this child's details?")) return;
        onClose();
    };

    const save = (e) => {
        e.preventDefault();
        setBusy(true);
        const opts = { preserveScroll: true, onSuccess: onClose, onError: setErrors, onFinish: () => setBusy(false) };
        const body = { student_name: name, grade_level: grade };
        if (child) router.patch(route('parent.children.update', child.id), body, opts);
        else router.post(route('parent.children.store'), body, opts);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <form onSubmit={save} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between">
                    <h3 className="text-2xl font-bold" style={FONT_HEAD}>{child ? 'Edit child' : 'Add a child'}</h3>
                    <button type="button" onClick={close} aria-label="Close" className="rounded-full px-2 text-2xl leading-none hover:bg-gray-100">&times;</button>
                </div>
                <label className="mt-4 block">
                    <span>Child's name</span>
                    <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} />
                    {errors.student_name && <span className="text-sm text-red-700">{errors.student_name}</span>}
                </label>
                <label className="mt-4 block">
                    <span>Grade level</span>
                    <select className={FIELD} value={grade} onChange={(e) => setGrade(e.target.value)}>
                        <option value="">Select a grade</option>
                        {grades.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    {errors.grade_level && <span className="text-sm text-red-700">{errors.grade_level}</span>}
                </label>
                <div className="mt-6 flex justify-end gap-3">
                    <button type="button" onClick={close} className="rounded-xl border-[1.5px] border-black bg-white px-5 py-2">Cancel</button>
                    <button type="submit" disabled={busy} className="rounded-xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-2 disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
                </div>
            </form>
        </div>
    );
}

function RemoveChild({ child }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    if (child.sessions_count > 0) {
        return <span className="text-sm text-gray-700">Has booked sessions, so it can’t be removed</span>;
    }

    if (!confirming) {
        return (
            <button type="button" onClick={() => setConfirming(true)} className="rounded-xl border-[1.5px] border-red-700 bg-white px-4 py-2 text-red-700 hover:bg-red-50">
                Remove
            </button>
        );
    }

    const remove = () => {
        setBusy(true);
        router.delete(route('parent.children.destroy', child.id), { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    return (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={'Remove ' + child.student_name}>
            <span className="text-sm">Remove {child.student_name}? This can’t be undone.</span>
            <button type="button" disabled={busy} onClick={remove} className="rounded-xl border-[1.5px] border-red-700 bg-red-700 px-4 py-2 text-white hover:bg-red-800 disabled:opacity-60">
                {busy ? 'Removing...' : 'Remove ' + child.student_name}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-xl border-[1.5px] border-black bg-white px-4 py-2">Keep</button>
        </div>
    );
}

export default function Children({ children = [], grades = [] }) {
    const [editing, setEditing] = useState(null);
    const [adding, setAdding] = useState(false);
    const { errors = {} } = usePage().props;

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>My Child</h1>
                    <p className="text-lg text-gray-800">Your children's details are used for booking and pricing.</p>
                </div>
            }
        >
            <Head title="My Child" />
            <div className="space-y-6 px-6 pb-12 pt-6 sm:px-8">
                <button type="button" onClick={() => setAdding(true)} className="rounded-xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-2 hover:opacity-80">+ Add a child</button>

                {errors.child && <p role="alert" className="rounded-2xl border-[1.5px] border-[#B03030] bg-[#FBE3E3] px-4 py-3 text-[#6B1B1B]">{errors.child}</p>}

                {children.length === 0 && <p className="text-gray-800">No child registered yet.</p>}

                <div className="grid gap-4 md:grid-cols-2">
                    {children.map((c) => (
                        <div key={c.id} className="flex items-center gap-4 rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] p-5">
                            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#006B6B] text-2xl font-bold text-white">{String(c.student_name || '?').charAt(0).toUpperCase()}</span>
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-2xl font-bold" style={FONT_HEAD}>{c.student_name}</div>
                                <div className="text-lg">{readable(c.grade_level)}</div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                                <button type="button" onClick={() => setEditing(c)} className="rounded-xl border-[1.5px] border-black bg-white px-4 py-2 hover:opacity-80">Edit</button>
                                <RemoveChild child={c} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            {adding && <ChildForm grades={grades} onClose={() => setAdding(false)} />}
            {editing && <ChildForm key={editing.id} child={editing} grades={grades} onClose={() => setEditing(null)} />}
        </AuthenticatedLayout>
    );
}