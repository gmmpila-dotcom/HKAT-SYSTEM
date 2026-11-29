import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDate } from '@/utils/formatDate';
import { Head, Link } from '@inertiajs/react';
import { Fragment, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const AVATARS = ['#5E7272', '#3B4A4A', '#3B1F7A', '#6B7A1F', '#006B6B', '#3C5BC4', '#5C6BA8', '#8A5AA8'];
const COLUMNS = 7;

function initials(name) {
    return (name || '?').split(' ').map((part) => part.charAt(0)).slice(0, 2).join('').toUpperCase();
}

function Search({ value, onChange }) {
    return (
        <div className="relative w-full max-w-md">
            <svg className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
                type="text"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="Search name, grade, tutor, or subject"
                aria-label="Search students"
                className="w-full rounded-2xl border-[1.5px] border-black bg-[#D9D9D9] py-3 pl-12 pr-4 focus:border-black focus:ring-0"
            />
        </div>
    );
}

// Shows the first few subjects and folds the rest into a "+N" chip, so a row never grows taller.
function SubjectChips({ subjects = [], max = 3 }) {
    if (subjects.length === 0) {
        return <span className="text-gray-600">-</span>;
    }

    const shown = subjects.slice(0, max);
    const rest = subjects.slice(max);

    return (
        <div className="flex flex-wrap gap-2">
            {shown.map((subject) => (
                <span key={subject} className="whitespace-nowrap rounded-full bg-[#EAF1D1] px-3 py-1 text-sm">{subject}</span>
            ))}
            {rest.length > 0 && (
                <span className="cursor-default whitespace-nowrap rounded-full border border-dashed border-gray-500 px-3 py-1 text-sm" title={rest.join(', ')}>
                    +{rest.length}
                </span>
            )}
        </div>
    );
}

function Progress({ completed, total }) {
    return (
        <span className="inline-block whitespace-nowrap rounded-full bg-[#BFEBC4] px-3 py-1 text-sm">{completed} of {total} completed</span>
    );
}

function Chevron({ open }) {
    return (
        <svg className={`h-4 w-4 transition-transform motion-reduce:transition-none ${open ? 'rotate-90' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
        </svg>
    );
}

function StudentRow({ student: s, open, onToggle }) {
    const tutors = s.tutors || [];
    const multi = tutors.length > 1;
    const hasCurrent = tutors.length > 0;

    return (
        <Fragment>
            <tr className="border-t border-black">
                <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        {multi ? (
                            <button
                                type="button"
                                onClick={onToggle}
                                aria-expanded={open}
                                aria-controls={`tutors-${s.id}`}
                                aria-label={`${open ? 'Hide' : 'Show'} tutors for ${s.name}`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B]"
                            >
                                <Chevron open={open} />
                            </button>
                        ) : (
                            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
                        )}
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white" style={{ backgroundColor: AVATARS[s.id % AVATARS.length] }}>
                            {initials(s.name)}
                        </span>
                        <span className="text-lg">{s.name}</span>
                    </div>
                </td>
                <td className="px-3 py-4 text-lg">{s.grade}</td>
                <td className="px-3 py-4">
                    <SubjectChips subjects={s.subjects} max={multi ? 2 : 3} />
                </td>
                <td className="px-3 py-4">
                    {!hasCurrent && <span className="text-gray-600">No current classes</span>}
                    {hasCurrent && (
                        <div className="text-lg">
                            {tutors[0].name}
                            {multi && <span className="ml-1 text-sm text-gray-600">+{tutors.length - 1} more</span>}
                        </div>
                    )}
                </td>
                <td className="px-3 py-4">
                    {hasCurrent ? (
                        <Progress completed={s.completed} total={s.total} />
                    ) : (
                        <>
                            <span className="inline-block whitespace-nowrap rounded-full bg-gray-200 px-3 py-1 text-sm">No current sessions</span>
                            {s.last_session && (
                                <div className="mt-1 whitespace-nowrap text-xs text-gray-600">Last session {formatDate(s.last_session)}</div>
                            )}
                        </>
                    )}
                </td>
                <td className="px-3 py-4">
                    <div className="text-lg">{s.parent || '-'}</div>
                    <div className="text-sm text-gray-600">{s.phone || 'No phone on file'}</div>
                </td>
                <td className="px-6 py-4">
                    <Link
                        href={route('admin.sessions.index', { student: s.id })}
                        className="inline-flex whitespace-nowrap rounded-xl border-[1.5px] border-[#006B6B] px-3 py-2 text-sm font-semibold text-[#006B6B] transition hover:bg-[#006B6B] hover:text-white"
                    >
                        View history{s.history_count > 0 ? ` (${s.history_count})` : ''}
                    </Link>
                </td>
            </tr>

            {multi && open && tutors.map((tutor, index) => (
                <tr key={tutor.id} id={index === 0 ? `tutors-${s.id}` : undefined} className="bg-[#F4FAFA]">
                    <td className="px-6 py-3" />
                    <td className="px-3 py-3" />
                    <td className="px-3 py-3">
                        <SubjectChips subjects={tutor.subjects} />
                    </td>
                    <td className="px-3 py-3">
                        <div className="flex items-center gap-2 text-lg">
                            <span className="-mt-3 h-5 w-3 shrink-0 rounded-bl-md border-b-2 border-l-2 border-gray-300" aria-hidden="true" />
                            {tutor.name}
                        </div>
                    </td>
                    <td className="px-3 py-3">
                        <Progress completed={tutor.completed} total={tutor.total} />
                    </td>
                    <td className="px-3 py-3" />
                    <td className="px-6 py-3" />
                </tr>
            ))}
        </Fragment>
    );
}

export default function Index({ students = [], windowDays = 30 }) {
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState(() => new Set());
    const needle = query.trim().toLowerCase();

    const rows = students.filter((s) =>
        [s.name, s.grade, s.parent, ...(s.subjects || []), ...(s.tutors || []).map((t) => t.name)]
            .join(' ')
            .toLowerCase()
            .includes(needle));

    const expandable = students.filter((s) => (s.tutors || []).length > 1).map((s) => s.id);
    const allOpen = expandable.length > 0 && expandable.every((id) => expanded.has(id));

    const toggle = (id) => setExpanded((current) => {
        const next = new Set(current);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
    });

    const toggleAll = () => setExpanded(allOpen ? new Set() : new Set(expandable));

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-3xl font-bold text-gray-900" style={FONT_HEAD}>Students</h1>
                    <p className="text-lg text-gray-800">{students.length} enrolled {students.length === 1 ? 'learner' : 'learners'}</p>
                </div>
            }
        >
            <Head title="Students" />

            <div className="space-y-5 px-6 pb-12 pt-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-3">
                    <Search value={query} onChange={setQuery} />
                    {expandable.length > 0 && (
                        <button
                            type="button"
                            onClick={toggleAll}
                            className="rounded-xl border-[1.5px] border-black px-4 py-3 text-sm font-medium hover:bg-gray-100"
                        >
                            {allOpen ? 'Collapse all' : 'Expand all'}
                        </button>
                    )}
                </div>

                <div className="overflow-x-auto rounded-3xl border-[1.5px] border-black bg-white">
                    <table className="w-full min-w-[1050px] text-left">
                        <thead className="bg-[#B3DFDF] text-sm uppercase tracking-wide">
                            <tr>
                                <th className="px-6 py-4 font-normal">Student</th>
                                <th className="px-3 py-4 font-normal">Grade</th>
                                <th className="px-3 py-4 font-normal">Current subjects</th>
                                <th className="px-3 py-4 font-normal">Current tutor</th>
                                <th className="px-3 py-4 font-normal">Progress</th>
                                <th className="px-3 py-4 font-normal">Parent contact</th>
                                <th className="px-6 py-4 font-normal"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={COLUMNS} className="px-6 py-6 text-gray-700">
                                        {students.length === 0 ? 'No students are enrolled yet.' : 'No students match your search.'}
                                    </td>
                                </tr>
                            )}
                            {rows.map((s) => (
                                <StudentRow key={s.id} student={s} open={expanded.has(s.id)} onToggle={() => toggle(s.id)} />
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="text-sm text-gray-600">
                    Current means sessions that are upcoming or happened in the last {windowDays} days. Use View history to see every session a student has booked.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}
