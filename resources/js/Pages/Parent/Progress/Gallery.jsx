import { teacherName } from '@/utils/teacherName';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { fmtTime } from '@/utils/format';
import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

const DOT = ' · ';

function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}


export default function Gallery({ children = [], student = null, groups = [] }) {
    const [subject, setSubject] = useState('all');
    const [open, setOpen] = useState(null);

    const counts = groups.reduce((all, g) => ({ ...all, [g.subject]: (all[g.subject] || 0) + g.photos.length }), {});
    const total = groups.reduce((sum, g) => sum + g.photos.length, 0);
    const shown = subject === 'all' ? groups : groups.filter((g) => g.subject === subject);
    const chip = (active) => 'rounded-full border px-4 py-1.5 ' + (active ? 'border-black bg-[#EAF1D1] font-semibold' : 'border-black bg-white hover:bg-gray-50');

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <Link href={route('parent.progress.index', student ? { student: student.id } : {})} className="inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline"><Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} /> Back to Progress</Link>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Gallery{student ? DOT + student.name : ''}</h1>
                    <p className="text-gray-800">Photos tutors took during sessions. Only you and the tutor can see them.</p>
                </div>
            }
        >
            <Head title="Gallery" />

            <div className="space-y-6 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {children.length > 1 && (
                    <div className="flex flex-wrap gap-2" aria-label="Child">
                        {children.map((c) => (
                            <Link
                                key={c.id}
                                href={route('parent.progress.gallery', { student: c.id })}
                                className={'rounded-full border px-4 py-1.5 ' + (student && c.id === student.id ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-gray-50')}
                            >
                                {c.name}
                            </Link>
                        ))}
                    </div>
                )}

                {groups.length === 0 ? (
                    <div className="rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] p-6">
                        <h2 className="font-display text-xl font-bold sm:text-2xl">No photos yet</h2>
                        <p className="mt-1 text-gray-800">When a tutor adds photos after a session, they show up here.</p>
                    </div>
                ) : (
                    <>
                        <div role="tablist" aria-label="Subject" className="flex flex-wrap gap-2">
                            <button type="button" role="tab" aria-selected={subject === 'all' ? 'true' : 'false'} onClick={() => setSubject('all')} className={chip(subject === 'all')}>All{DOT}{total}</button>
                            {Object.entries(counts).map(([name, count]) => (
                                <button key={name} type="button" role="tab" aria-selected={subject === name ? 'true' : 'false'} onClick={() => setSubject(name)} className={chip(subject === name)}>
                                    {name}{DOT}{count}
                                </button>
                            ))}
                        </div>

                        {shown.map((group) => (
                            <section key={group.id} className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-[#B3DFDF]">
                                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black/25 px-4 py-4 sm:px-6">
                                    <h2 className="font-display text-xl font-bold sm:text-2xl">{group.subject} with {group.tutor ? teacherName(group.tutor) : 'your tutor'}</h2>
                                    <span className="text-gray-800">{longDate(group.date)}{DOT}{fmtTime(group.start)}&ndash;{fmtTime(group.end)}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-3 p-4 sm:gap-4 sm:p-6 md:grid-cols-3 lg:grid-cols-4">
                                    {group.photos.map((photo) => (
                                        <figure key={photo.id} className="overflow-hidden rounded-2xl border border-[#8FB27A] bg-white">
                                            <button type="button" onClick={() => setOpen({ ...photo, group })} className="block w-full" aria-label={'Open photo' + (photo.caption ? ': ' + photo.caption : '')}>
                                                <img src={photo.url} alt={photo.caption || group.subject + ' session photo'} className="h-40 w-full object-cover" loading="lazy" />
                                            </button>
                                            {photo.caption && <figcaption className="px-3 py-2 text-sm">{photo.caption}</figcaption>}
                                        </figure>
                                    ))}
                                </div>
                                {group.note && (
                                    <p className="px-4 pb-5 sm:px-6"><span className="font-semibold">{group.tutor ? teacherName(group.tutor) : 'Tutor'}:</span> &ldquo;{group.note}&rdquo;</p>
                                )}
                            </section>
                        ))}
                    </>
                )}
            </div>

            <Modal show={Boolean(open)} onClose={() => setOpen(null)} maxWidth="2xl">
                {open && (
                    <div className="p-4">
                        <img src={open.url} alt={open.caption || open.group.subject + ' session photo'} className="max-h-[70vh] w-full rounded-xl object-contain" />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div className="font-semibold">{open.caption || open.group.subject}</div>
                                <div className="text-sm text-gray-700">{open.group.subject}{DOT}{longDate(open.group.date)}</div>
                            </div>
                            <div className="flex gap-2">
                                <a href={open.url + '?download=1'} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-[1.5px] border-black bg-[#B3DFDF] px-3.5 py-1.5 text-sm font-semibold hover:bg-[#9fd3d3]"><Icon name="download" className="h-4 w-4" strokeWidth={2} /> Download</a>
                                <Button variant="secondary" size="sm" onClick={() => setOpen(null)}>Close</Button>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
