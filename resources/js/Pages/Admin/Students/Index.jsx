import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { formatDate, initials } from '@/utils/format';
import { Head } from '@inertiajs/react';
import { Fragment, useState } from 'react';
import { Card, EmptyState, PAGE, PageHeader, SearchInput, TH, THEAD } from '../Partials/AdminUi';

const AVATARS = ['#5E7272', '#3B4A4A', '#3B1F7A', '#6B7A1F', '#006B6B', '#3C5BC4', '#5C6BA8', '#8A5AA8'];

// Shows the first few subjects; "+N" opens the rest in place (works on tap, not just hover).
function SubjectChips({ subjects = [], max = 3 }) {
    const [open, setOpen] = useState(false);
    if (subjects.length === 0) return <span className="text-gray-500">&mdash;</span>;

    const shown = open ? subjects : subjects.slice(0, max);
    const rest = subjects.length - max;

    return (
        <div className="flex flex-wrap gap-1.5">
            {shown.map((subject) => (
                <span key={subject} className="whitespace-nowrap rounded-full bg-[#EAF1D1] px-2.5 py-0.5 text-sm">{subject}</span>
            ))}
            {rest > 0 && (
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    aria-expanded={open}
                    className="whitespace-nowrap rounded-full border border-dashed border-gray-500 px-2.5 py-0.5 text-sm hover:bg-gray-50"
                >
                    {open ? 'Show less' : '+' + rest + ' more'}
                </button>
            )}
        </div>
    );
}

function Progress({ completed, total }) {
    return <span className="inline-block whitespace-nowrap rounded-full bg-[#DCEBCF] px-2.5 py-0.5 text-sm text-[#2F4A22]">{completed} of {total} completed</span>;
}

function Avatar({ student }) {
    return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ backgroundColor: AVATARS[student.id % AVATARS.length] }}>
            {initials(student.name)}
        </span>
    );
}

function ProgressCell({ student: s }) {
    if ((s.tutors || []).length > 0) return <Progress completed={s.completed} total={s.total} />;
    return (
        <>
            <span className="inline-block whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-0.5 text-sm text-gray-700">No current sessions</span>
            {s.last_session && <div className="mt-1 whitespace-nowrap text-xs text-gray-600">Last session {formatDate(s.last_session)}</div>}
        </>
    );
}

function HistoryButton({ student: s }) {
    return (
        <Button href={route('admin.sessions.index', { student: s.id })} variant="secondary" size="sm" icon="clipboard">
            History{s.history_count > 0 ? ` (${s.history_count})` : ''}
        </Button>
    );
}

function Contact({ student: s }) {
    return (
        <>
            <div>{s.parent || '-'}</div>
            <div className="inline-flex items-center gap-1 text-sm text-gray-600">
                {s.phone ? <><Icon name="phone" className="h-3.5 w-3.5" />{s.phone}</> : 'No phone on file'}
            </div>
        </>
    );
}

function StudentRow({ student: s, open, onToggle }) {
    const tutors = s.tutors || [];
    const multi = tutors.length > 1;

    return (
        <Fragment>
            <tr className="border-t border-black/15 align-top">
                <td className="px-4 py-3 pl-6">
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
                                <Icon name="chevronRight" className={'h-4 w-4 transition-transform motion-reduce:transition-none ' + (open ? 'rotate-90' : '')} strokeWidth={2.4} />
                            </button>
                        ) : (
                            <span className="h-8 w-8 shrink-0" aria-hidden="true" />
                        )}
                        <Avatar student={s} />
                        <div className="min-w-0">
                            <div className="font-semibold">{s.name}</div>
                            <div className="text-xs text-gray-600">{s.grade}</div>
                        </div>
                    </div>
                </td>
                <td className="px-4 py-3"><SubjectChips subjects={s.subjects} max={multi ? 2 : 3} /></td>
                <td className="px-4 py-3">
                    {tutors.length === 0 ? <span className="text-gray-500">&mdash;</span> : (
                        <div>
                            {tutors[0].name}
                            {multi && <span className="ml-1 text-xs text-gray-600">+{tutors.length - 1} more</span>}
                        </div>
                    )}
                </td>
                <td className="px-4 py-3"><ProgressCell student={s} /></td>
                <td className="hidden px-4 py-3 lg:table-cell"><Contact student={s} /></td>
                <td className="px-4 py-3 pr-6 text-right"><HistoryButton student={s} /></td>
            </tr>

            {multi && open && tutors.map((tutor, index) => (
                <tr key={tutor.id} id={index === 0 ? `tutors-${s.id}` : undefined} className="bg-[#F4FAFA]">
                    <td className="px-4 py-2 pl-6" />
                    <td className="px-4 py-2"><SubjectChips subjects={tutor.subjects} /></td>
                    <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                            <span className="-mt-3 h-5 w-3 shrink-0 rounded-bl-md border-b-2 border-l-2 border-gray-300" aria-hidden="true" />
                            {tutor.name}
                        </div>
                    </td>
                    <td className="px-4 py-2"><Progress completed={tutor.completed} total={tutor.total} /></td>
                    <td className="hidden px-4 py-2 lg:table-cell" />
                    <td className="px-4 py-2 pr-6" />
                </tr>
            ))}
        </Fragment>
    );
}

// Phones: one card per student, with every current tutor listed.
function StudentCard({ student: s }) {
    const tutors = s.tutors || [];
    return (
        <li className="space-y-3 px-4 py-4">
            <div className="flex items-center gap-3">
                <Avatar student={s} />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-gray-600">{s.grade}</p>
                </div>
                <ProgressCell student={s} />
            </div>
            <SubjectChips subjects={s.subjects} />
            {tutors.length > 0 && (
                <p className="text-sm text-gray-700"><span className="text-gray-500">Tutors: </span>{tutors.map((t) => t.name).join(', ')}</p>
            )}
            <div className="flex flex-wrap items-end justify-between gap-3 text-sm">
                <div><Contact student={s} /></div>
                <HistoryButton student={s} />
            </div>
        </li>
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
            header={<PageHeader title="Students" subtitle={students.length + ' enrolled ' + (students.length === 1 ? 'learner' : 'learners')} />}
        >
            <Head title="Students" />

            <div className={PAGE}>
                <Card bodyClass="">
                    <div className="flex flex-col gap-3 border-b border-black/15 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
                        <SearchInput value={query} onChange={setQuery} placeholder="Search name, grade, tutor or subject" label="Search students" />
                        {expandable.length > 0 && (
                            <Button variant="ghost" size="sm" icon={allOpen ? 'chevronDown' : 'chevronRight'} onClick={toggleAll} className="hidden self-start md:inline-flex">
                                {allOpen ? 'Collapse all tutors' : 'Expand all tutors'}
                            </Button>
                        )}
                    </div>

                    {rows.length === 0 ? (
                        <EmptyState icon="child" title={students.length === 0 ? 'No students yet' : 'No students match'}>
                            {students.length === 0 ? 'Students appear here once parents add their children.' : 'Try another name, tutor or subject.'}
                        </EmptyState>
                    ) : (
                        <>
                            <ul className="divide-y divide-black/15 md:hidden">
                                {rows.map((s) => <StudentCard key={s.id} student={s} />)}
                            </ul>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-left text-sm">
                                    <thead className={THEAD}>
                                        <tr>
                                            <th className={TH + ' pl-6'}>Student</th>
                                            <th className={TH}>Current subjects</th>
                                            <th className={TH}>Current tutor</th>
                                            <th className={TH}>Progress</th>
                                            <th className={TH + ' hidden lg:table-cell'}>Parent contact</th>
                                            <th className={TH + ' pr-6'}><span className="sr-only">Actions</span></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((s) => (
                                            <StudentRow key={s.id} student={s} open={expanded.has(s.id)} onToggle={() => toggle(s.id)} />
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </Card>

                <p className="flex items-start gap-2 text-sm text-gray-600">
                    <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
                    Current means sessions that are upcoming or happened in the last {windowDays} days. Use History to see every session a student has booked.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}
