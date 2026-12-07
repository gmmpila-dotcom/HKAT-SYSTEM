import { teacherName } from '@/utils/teacherName';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import Modal from '@/Components/Modal';
import Icon from '@/Components/Icon';
import Button from '@/Components/Button';
import { fmtTime } from '@/utils/format';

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

function hoursText(hours) {
    return (Number.isInteger(hours) ? hours : hours.toFixed(1)) + (hours === 1 ? ' hr' : ' hrs');
}

function Stat({ label, value }) {
    return (
        <div className="rounded-2xl border border-[#8FB27A] bg-[#EAF1D1] px-4 py-3 sm:px-5">
            <div className="text-sm text-[#3d4a33]">{label}</div>
            <div className="font-display text-2xl font-semibold text-[#006B6B] sm:text-3xl">{value}</div>
        </div>
    );
}

// Tap a thumbnail to see the photo large, without leaving the page.
function Lightbox({ photo, subject, studentId, onClose }) {
    return (
        <Modal show={Boolean(photo)} onClose={onClose} maxWidth="2xl">
            {photo && (
                <div className="p-3 sm:p-4">
                    <img src={photo.url} alt={photo.caption || subject + ' session photo'} className="max-h-[70vh] w-full rounded-xl bg-black/5 object-contain" />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <div className="font-semibold">{photo.caption || subject}</div>
                            <div className="text-sm text-gray-700">{subject}</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="soft" size="sm" icon="image" href={route('parent.progress.gallery', { student: studentId })}>All photos</Button>
                            <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
                        </div>
                    </div>
                </div>
            )}
        </Modal>
    );
}

function SubjectCard({ course, studentId }) {
    const [open, setOpen] = useState(null);

    return (
        <section data-focus={'subject-' + course.subject} className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/25 px-4 py-4 sm:px-6">
                <div className="min-w-0">
                    <h3 className="font-display text-xl font-bold sm:text-2xl">{course.subject}</h3>
                    <p className="text-gray-800">with {course.tutor ? teacherName(course.tutor) : 'your tutor'}</p>
                </div>
                <span className="rounded-full border border-black/50 bg-[#EAF1D1] px-3 py-1 text-sm">
                    {course.sessions} {course.sessions === 1 ? 'session' : 'sessions'}{DOT}{hoursText(course.hours)}{DOT}last {shortDate(course.last)}
                </span>
            </div>
            <div className="space-y-3 px-4 py-4 sm:px-6">
                {course.note ? (
                    <div className="rounded-2xl bg-white px-4 py-3">
                        <div className="text-sm font-semibold text-[#006B6B]">Latest feedback{DOT}{longDate(course.note.date)}</div>
                        <p className="mt-1 leading-relaxed sm:text-lg">&ldquo;{course.note.text}&rdquo;</p>
                    </div>
                ) : (
                    <p className="text-gray-800">No feedback for {course.subject} yet. It appears here after a session.</p>
                )}
                {course.photoCount > 0 && (
                    <div className="flex flex-wrap items-center gap-3">
                        {course.photos.map((photo) => (
                            <button
                                key={photo.id}
                                type="button"
                                onClick={() => setOpen(photo)}
                                aria-label={'Open photo' + (photo.caption ? ': ' + photo.caption : '')}
                                className="overflow-hidden rounded-xl border border-[#8FB27A] bg-white transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B]"
                            >
                                <img src={photo.url} alt={photo.caption || course.subject + ' session photo'} className="h-20 w-28 object-cover" loading="lazy" />
                            </button>
                        ))}
                        <Link href={route('parent.progress.gallery', { student: studentId })} className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-[#006B6B] hover:underline">
                            See all {course.photoCount} {course.photoCount === 1 ? 'photo' : 'photos'} <Icon name="chevronRight" className="h-4 w-4" strokeWidth={2} />
                        </Link>
                    </div>
                )}
            </div>
            <Lightbox photo={open} subject={course.subject} studentId={studentId} onClose={() => setOpen(null)} />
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
                            <h3 className="font-display text-xl font-bold sm:text-2xl">No sessions yet</h3>
                            <p className="mt-1 text-gray-800">After {student.name}&rsquo;s first session, the tutor&rsquo;s feedback and photos show up here.</p>
                        </div>
                    )}
                    {student.subjects.map((course) => <SubjectCard key={course.subject} course={course} studentId={student.id} />)}

                    {student.notStarted.length > 0 && (
                        <section className="rounded-3xl border border-dashed border-gray-500 bg-gray-50 px-4 py-4 sm:px-6">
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
                        <section className="rounded-3xl border border-black/30 bg-white px-4 py-4 sm:px-6">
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
                        <h3 className="border-b border-black/25 px-5 py-4 font-display text-xl font-bold sm:text-2xl">Milestones</h3>
                        {student.milestones.length === 0 ? (
                            <p className="px-5 py-4 text-gray-800">Milestones appear as {student.name} completes sessions.</p>
                        ) : (
                            <ul>
                                {student.milestones.map((m, i) => (
                                    <li key={i} className="flex items-start gap-3 border-b border-black/15 px-5 py-3 last:border-b-0">
                                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black bg-[#FDE08A]">
                                            <Icon name="star" className="h-4 w-4" strokeWidth={2} />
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
                        className="flex items-center justify-between gap-3 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-4 hover:opacity-90"
                    >
                        <span>
                            <span className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl"><Icon name="image" className="h-5 w-5" /> Gallery</span>
                            <span className="text-sm text-gray-800">
                                {student.photoCount > 0 ? student.photoCount + ' ' + (student.photoCount === 1 ? 'photo' : 'photos') + ' from ' + student.name + '’s sessions' : 'Photos from sessions will show here'}
                            </span>
                        </span>
                        <Icon name="arrowRight" className="h-5 w-5 shrink-0 text-[#006B6B]" strokeWidth={2} />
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
                    <h1 className="font-display text-2xl font-bold text-gray-900">Progress</h1>
                    <p className="text-gray-800">Feedback and photos from your child&rsquo;s tutors, after every session.</p>
                </div>
            }
        >
            <Head title="Progress" />

            <div className="space-y-6 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {students.length === 0 ? (
                    <div className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                        <p className="text-lg">Add your child on <Link href={route('parent.children.index')} className="font-semibold underline">My Children</Link> to see their progress here.</p>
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
                                        {s.name}{s.grade ? DOT + s.grade : ''}
                                    </button>
                                ))}
                            </div>
                        )}
                        <h2 className="font-display text-xl font-bold sm:text-2xl">{active.name}&rsquo;s progress</h2>
                        <ChildProgress student={active} />
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
