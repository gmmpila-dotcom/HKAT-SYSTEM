import { teacherName } from '@/utils/teacherName';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' · ';

function shortDate(iso) {
    if (!iso) return '-';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(value) {
    if (!value) return '';
    const [h, m] = value.split(':').map(Number);
    return (h % 12 === 0 ? 12 : h % 12) + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM');
}

function hoursText(hours) {
    return (Number.isInteger(hours) ? hours : hours.toFixed(1)) + (hours === 1 ? ' hr' : ' hrs');
}

function Stat({ label, value }) {
    return (
        <div className="rounded-2xl border border-[#8FB27A] bg-[#EAF1D1] px-5 py-3">
            <div className="text-sm text-[#3d4a33]">{label}</div>
            <div className="text-3xl font-semibold text-[#006B6B]" style={FONT_HEAD}>{value}</div>
        </div>
    );
}

function PhotoIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-8 8" />
        </svg>
    );
}

function SubjectCard({ course, studentId }) {
    return (
        <section data-focus={'subject-' + course.subject} className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/25 px-6 py-4">
                <div>
                    <h3 className="text-2xl" style={FONT_HEAD}>{course.subject}</h3>
                    <p className="text-gray-800">with {course.tutor ? teacherName(course.tutor) : 'your tutor'}</p>
                </div>
                <span className="rounded-full border border-black bg-[#EAF1D1] px-4 py-1">
                    {course.sessions} {course.sessions === 1 ? 'session' : 'sessions'}{DOT}{hoursText(course.hours)}{DOT}last {shortDate(course.last)}
                </span>
            </div>
            <div className="space-y-3 px-6 py-4">
                {course.note ? (
                    <div className="rounded-2xl bg-white px-4 py-3">
                        <div className="text-sm font-semibold text-[#006B6B]">Latest feedback{DOT}{longDate(course.note.date)}</div>
                        <p className="mt-1 text-lg leading-relaxed">&ldquo;{course.note.text}&rdquo;</p>
                    </div>
                ) : (
                    <p className="text-gray-800">No feedback for {course.subject} yet. It appears here after a session.</p>
                )}
                {course.photoCount > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                        {course.photos.map((photo) => (
                            <img key={photo.id} src={photo.url} alt={photo.caption || course.subject + ' session photo'} className="h-20 w-28 rounded-xl border border-[#8FB27A] object-cover" />
                        ))}
                        <Link href={route('parent.progress.gallery', { student: studentId })} className="inline-flex min-h-[40px] items-center font-semibold text-[#006B6B] hover:underline">
                            See all {course.photoCount} {course.photoCount === 1 ? 'photo' : 'photos'}
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}

function ChildProgress({ student }) {
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <Stat label="Sessions done" value={student.stats.sessions} />
                <Stat label="Hours learned" value={Number.isInteger(student.stats.hours) ? student.stats.hours : student.stats.hours.toFixed(1)} />
                <Stat label="Subjects" value={student.stats.subjects} />
                <Stat label="Last session" value={shortDate(student.stats.last)} />
            </div>

            <div className="flex flex-wrap items-start gap-6">
                <div className="min-w-0 flex-[999_1_560px] space-y-5">
                    {student.subjects.length === 0 && (
                        <div className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                            <h3 className="text-2xl" style={FONT_HEAD}>No sessions yet</h3>
                            <p className="mt-1 text-gray-800">After {student.name}&rsquo;s first session, the tutor&rsquo;s feedback and photos show up here.</p>
                        </div>
                    )}
                    {student.subjects.map((course) => <SubjectCard key={course.subject} course={course} studentId={student.id} />)}

                    {student.notStarted.length > 0 && (
                        <section className="rounded-3xl border border-dashed border-gray-500 bg-gray-50 px-6 py-4">
                            <h3 className="font-semibold text-gray-700">Not started yet</h3>
                            <ul className="mt-1 space-y-1 text-gray-700">
                                {student.notStarted.map((item) => (
                                    <li key={item.subject} className="flex flex-wrap justify-between gap-2">
                                        <span>{item.subject} with {item.tutor ? teacherName(item.tutor) : 'a tutor'}</span>
                                        <span>First session {longDate(item.first)}{DOT}{fmtTime(item.start)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {student.earlierNotes.length > 0 && (
                        <section className="rounded-3xl border border-black/30 bg-white px-6 py-4">
                            <h3 className="font-semibold">Earlier notes from tutors</h3>
                            <ul className="mt-2 space-y-2">
                                {student.earlierNotes.map((note, i) => (
                                    <li key={i} className="text-gray-800">
                                        &ldquo;{note.text}&rdquo; <span className="text-sm text-gray-600">&mdash; {note.tutor ? teacherName(note.tutor) : 'Tutor'}, {shortDate(note.date)}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>

                <aside className="min-w-0 flex-[1_1_300px] space-y-5">
                    <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF]">
                        <h3 className="border-b border-black/25 px-6 py-4 text-2xl" style={FONT_HEAD}>Milestones</h3>
                        {student.milestones.length === 0 ? (
                            <p className="px-6 py-4 text-gray-800">Milestones appear as {student.name} completes sessions.</p>
                        ) : (
                            <ul>
                                {student.milestones.map((m, i) => (
                                    <li key={i} className="flex items-start gap-3 border-b border-black/15 px-6 py-3 last:border-b-0">
                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-[#FDE08A]">
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg>
                                        </span>
                                        <div>
                                            <div className="font-semibold">{m.title}</div>
                                            <div className="text-sm text-gray-800">{m.detail ? m.detail + DOT : ''}{shortDate(m.date)}</div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <Link
                        href={route('parent.progress.gallery', { student: student.id })}
                        className="flex items-center justify-between rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] px-6 py-4 hover:opacity-90"
                    >
                        <span>
                            <span className="flex items-center gap-2 text-2xl" style={FONT_HEAD}><PhotoIcon /> Gallery</span>
                            <span className="text-sm text-gray-800">
                                {student.photoCount > 0 ? student.photoCount + ' ' + (student.photoCount === 1 ? 'photo' : 'photos') + ' from ' + student.name + '’s sessions' : 'Photos from sessions will show here'}
                            </span>
                        </span>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#006B6B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </Link>
                </aside>
            </div>
        </div>
    );
}

export default function Index({ students = [], selected = null }) {
    const [activeId, setActiveId] = useState(() => (students.find((s) => s.id === selected) || students[0] || {}).id);
    const active = students.find((s) => s.id === activeId) || students[0];

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="text-2xl font-bold text-gray-900" style={FONT_HEAD}>Progress</h1>
                    <p className="text-lg text-gray-800">Feedback and photos from your child&rsquo;s tutors, after every session.</p>
                </div>
            }
        >
            <Head title="Progress" />

            <div className="space-y-6 px-6 pb-12 pt-6 sm:px-8">
                {students.length === 0 ? (
                    <div className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                        <p className="text-lg">Add your child on <Link href={route('parent.children.index')} className="font-semibold underline">My Child</Link> to see their progress here.</p>
                    </div>
                ) : (
                    <>
                        {students.length > 1 && (
                            <div role="tablist" aria-label="Child" className="flex flex-wrap gap-2">
                                {students.map((s) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={s.id === active.id ? 'true' : 'false'}
                                        onClick={() => setActiveId(s.id)}
                                        className={'rounded-full border px-5 py-2 text-lg ' + (s.id === active.id ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-gray-50')}
                                    >
                                        {s.name}{DOT}{s.grade}
                                    </button>
                                ))}
                            </div>
                        )}
                        <h2 className="text-2xl font-bold" style={FONT_HEAD}>{active.name}&rsquo;s progress</h2>
                        <ChildProgress student={active} />
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
