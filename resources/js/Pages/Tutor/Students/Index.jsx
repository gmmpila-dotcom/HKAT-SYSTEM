import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import WrapUpPanel from '@/Components/WrapUpPanel';
import { fmtTime, initials } from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import { useMemo, useRef, useState } from 'react';

const DOT = ' · ';

function day(iso, withWeekday = true) {
    if (!iso) return '-';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', withWeekday ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric' });
}

const time = fmtTime;


function num(value) {
    return Number.isInteger(value) ? value : value.toFixed(1);
}

function Avatar({ name, size = 'h-12 w-12 text-base' }) {
    return (
        <span className={'flex shrink-0 items-center justify-center rounded-xl bg-[#006B6B] font-bold text-white ' + size}>
            {initials(name)}
        </span>
    );
}

function StudentList({ students, activeId, onPick }) {
    const [query, setQuery] = useState('');
    const shown = students.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <aside className="min-w-0 flex-[1_1_280px] space-y-3 lg:max-w-sm">
            <label className="block">
                <span className="sr-only">Search a student</span>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search a student"
                    className="w-full rounded-full border border-black px-4 py-2.5 focus:border-[#006B6B] focus:ring-[#006B6B]"
                />
            </label>
            <ul className="space-y-2">
                {shown.map((s) => {
                    const active = s.id === activeId;
                    const sub = s.next ? 'Next ' + day(s.next.date, false) : s.stats.last ? 'Last ' + day(s.stats.last, false) : 'No sessions yet';
                    return (
                        <li key={s.id}>
                            <button
                                type="button"
                                onClick={() => onPick(s.id)}
                                aria-current={active ? 'true' : undefined}
                                className={'flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ' + (active ? 'border-2 border-[#006B6B] bg-[#EAF1D1]' : 'border-black bg-white hover:bg-gray-50')}
                            >
                                <Avatar name={s.name} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-lg font-semibold">{s.name}</span>
                                    <span className="block truncate text-sm text-gray-700">{s.grade}{DOT}{sub}</span>
                                </span>
                                {s.needsNote.length > 0 && (
                                    <span className="shrink-0 rounded-full border border-black bg-[#FDE08A] px-2 py-0.5 text-xs font-bold" title="Sessions that need a note">
                                        {s.needsNote.length}
                                    </span>
                                )}
                            </button>
                        </li>
                    );
                })}
                {shown.length === 0 && <li className="px-2 text-gray-700">No student matches &ldquo;{query}&rdquo;.</li>}
            </ul>
        </aside>
    );
}

function Stat({ label, value }) {
    return (
        <div className="rounded-2xl border border-[#8FB27A] bg-[#EAF1D1] px-4 py-3">
            <div className="text-sm text-[#3d4a33]">{label}</div>
            <div className="font-display text-2xl font-semibold text-[#006B6B]">{value}</div>
        </div>
    );
}

function NoteBadge({ session }) {
    const photos = session.photos.length;
    if (!session.progress_note && photos === 0) {
        return <span className="rounded-full border border-[#B98A00] bg-[#FBE7A6] px-2.5 py-0.5 text-xs font-medium text-[#6B4E00]">No note yet</span>;
    }
    return (
        <span className="rounded-full border border-[#5d7a49] bg-[#EAF1D1] px-2.5 py-0.5 text-xs font-medium text-[#2f4a22]">
            {session.progress_note ? 'Note' : 'No note'}{photos > 0 ? DOT + photos + (photos === 1 ? ' photo' : ' photos') : ''}
        </span>
    );
}

function SubjectCard({ card, onWrap }) {
    return (
        <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/20 bg-[#B3DFDF] px-5 py-3 sm:px-6">
                <h3 className="font-display text-xl font-semibold sm:text-2xl">{card.subject}</h3>
                <span className="text-sm text-gray-800">
                    {card.sessions} {card.sessions === 1 ? 'session' : 'sessions'}{DOT}{num(card.hours)} hrs{DOT}last {day(card.last, false)}
                </span>
            </div>

            <div className="space-y-4 px-5 py-4 sm:px-6">
                <div>
                    <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold uppercase tracking-wide text-[#006B6B]">Your latest note</span>
                        {card.note && <span className="text-sm text-gray-600">{day(card.note.date)} &middot; shown to the parent</span>}
                    </div>
                    {card.note ? (
                        <p className="rounded-2xl bg-[#F4F8EC] px-4 py-3 text-lg leading-relaxed">{card.note.text}</p>
                    ) : (
                        <p className="text-gray-700">No note for {card.subject} yet.</p>
                    )}
                </div>

                {card.photoCount > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        {card.photos.map((photo) => (
                            <img key={photo.id} src={photo.url} alt={photo.caption || card.subject + ' photo'} className="h-16 w-24 rounded-lg border border-[#8FB27A] object-cover" />
                        ))}
                        {card.photoCount > card.photos.length && <span className="text-sm text-gray-700">+{card.photoCount - card.photos.length} more</span>}
                    </div>
                )}

                <div>
                    <div className="mb-1 text-sm font-semibold uppercase tracking-wide text-gray-700">Recent sessions</div>
                    <ul className="divide-y divide-black/10 rounded-2xl border border-black/15">
                        {card.history.map((session) => (
                            <li key={session.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
                                <span className="truncate">{day(session.session_date)}{DOT}{time(session.start_time)}</span>
                                <NoteBadge session={session} />
                                <Button size="sm" variant="secondary" onClick={() => onWrap(session)} aria-label={(session.progress_note || session.photos.length ? 'Edit note for ' : 'Add note for ') + day(session.session_date)}>
                                    {session.progress_note || session.photos.length ? 'Edit' : 'Add'}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </section>
    );
}

// Opens the chat with this student's parent, or starts one about their latest session.
function MessageParent({ student }) {
    const [busy, setBusy] = useState(false);

    if (student.conversationId) {
        return <Button variant="secondary" icon="chat" href={route('messages.show', student.conversationId)}>Message parent</Button>;
    }
    if (!student.chatSessionId) return null;

    const start = () => {
        setBusy(true);
        router.post(route('messages.store'), { session_id: student.chatSessionId }, { onFinish: () => setBusy(false) });
    };

    return <Button variant="secondary" icon="chat" onClick={start} busy={busy} busyLabel="Opening...">Message parent</Button>;
}

function StudentDetail({ student, onWrap, detailRef }) {
    return (
        <div ref={detailRef} className="min-w-0 flex-[999_1_600px] scroll-mt-24 space-y-5">
            <section className="flex flex-wrap items-center gap-4 rounded-3xl border-[1.5px] border-black bg-[#B3DFDF] px-5 py-5 sm:px-6">
                <Avatar name={student.name} size="h-16 w-16 text-xl" />
                <div className="min-w-0 flex-1">
                    <h2 className="font-display text-2xl font-bold sm:text-3xl">{student.name}</h2>
                    <p>{student.grade}{DOT}Parent: {student.parent.name || '-'}{student.parent.phone ? DOT + student.parent.phone : ''}</p>
                    <p className="text-gray-800">
                        {student.next ? 'Next session: ' + day(student.next.date) + DOT + time(student.next.start) + DOT + student.next.subject : 'No upcoming session'}
                    </p>
                </div>
                <MessageParent student={student} />
            </section>

            {student.notesForTutors && (
                <section className="rounded-3xl border border-[#d9c27a] bg-[#FFF8DC] px-5 py-4 sm:px-6">
                    <div className="text-sm font-bold uppercase tracking-wide text-[#6B4E00]">From {student.name}&rsquo;s parent</div>
                    <p className="mt-1 whitespace-pre-line text-lg leading-relaxed">{student.notesForTutors}</p>
                </section>
            )}

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Sessions with you" value={student.stats.sessions} />
                <Stat label="Hours" value={num(student.stats.hours)} />
                <Stat label="Subjects" value={student.stats.subjects} />
                <Stat label="Last session" value={student.stats.last ? day(student.stats.last, false) : '-'} />
            </div>

            {student.needsNote.length > 0 && (
                <section className="rounded-3xl border-[1.5px] border-black bg-[#FFF8DC] px-5 py-4 sm:px-6">
                    <h3 className="text-lg font-semibold">Needs a note ({student.needsNote.length})</h3>
                    <p className="text-sm text-gray-700">The parent sees your note and photos on their Progress page.</p>
                    <ul className="mt-3 space-y-2">
                        {student.needsNote.map((session) => (
                            <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/20 bg-white px-4 py-2.5">
                                <span><span className="font-semibold">{session.subject}</span>{DOT}{day(session.session_date)}{DOT}{time(session.start_time)}</span>
                                <Button size="sm" icon="camera" onClick={() => onWrap(session)}>Add note &amp; photos</Button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {student.subjectCards.length === 0 ? (
                <section className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-5 sm:px-6">
                    <h3 className="font-display text-xl font-semibold sm:text-2xl">No finished sessions yet</h3>
                    <p className="text-gray-800">After your first session with {student.name}, your notes and photos show up here.</p>
                </section>
            ) : (
                student.subjectCards.map((card) => <SubjectCard key={card.subject} card={card} onWrap={onWrap} />)
            )}

            {student.earlierNotes.length > 0 && (
                <section className="rounded-3xl border border-black/25 px-5 py-4 sm:px-6">
                    <h3 className="font-semibold">Earlier notes</h3>
                    <p className="text-sm text-gray-600">Written before notes were tied to a session. Read-only.</p>
                    <ul className="mt-2 space-y-2">
                        {student.earlierNotes.map((note) => (
                            <li key={note.id} className="text-gray-800">
                                {note.text} <span className="text-sm text-gray-600">{DOT}{day(note.date, false)}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

export default function Index({ students = [], needsTotal = 0 }) {
    const [activeId, setActiveId] = useState(students[0]?.id ?? null);
    const [wrapId, setWrapId] = useState(null);
    const active = students.find((s) => s.id === activeId) || students[0];

    // Find the wrap-up session again in fresh props after a save or photo removal.
    const wrapSession = useMemo(() => {
        if (!wrapId || !active) return null;
        return active.subjectCards.flatMap((c) => c.history).concat(active.needsNote).find((s) => s.id === wrapId) || null;
    }, [wrapId, active]);

    // When the list and details are stacked (phones, small tablets), jump to the details.
    const detailRef = useRef(null);
    const pick = (id) => {
        setActiveId(id);
        const el = detailRef.current;
        if (el && el.getBoundingClientRect().top > window.innerHeight * 0.6) {
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            requestAnimationFrame(() => el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">My students</h1>
                    <p className="text-gray-700">
                        {students.length} {students.length === 1 ? 'student' : 'students'}
                        {needsTotal > 0 ? DOT + needsTotal + (needsTotal === 1 ? ' session needs' : ' sessions need') + ' a note' : ''}
                    </p>
                </div>
            }
        >
            <Head title="My Students" />

            <div className="px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                {students.length === 0 ? (
                    <div className="flex items-center gap-3 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                        <Icon name="users" className="h-6 w-6 shrink-0 text-[#006B6B]" />
                        You have no students yet. Once a parent books a session with you, they appear here.
                    </div>
                ) : (
                    <div className="flex flex-wrap items-start gap-6">
                        <StudentList students={students} activeId={active.id} onPick={pick} />
                        <StudentDetail student={active} detailRef={detailRef} onWrap={(session) => setWrapId(session.id)} />
                    </div>
                )}
            </div>

            <WrapUpPanel session={wrapSession} onClose={() => setWrapId(null)} />
        </AuthenticatedLayout>
    );
}
