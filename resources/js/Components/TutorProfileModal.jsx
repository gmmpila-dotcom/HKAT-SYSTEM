import { useEffect, useState } from 'react';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import WeekAvailability, { weekHourCount } from '@/Components/WeekAvailability';
import { ProfileCover, SectionTitle, StatTile, SubjectChip, VerifiedBadge } from '@/Components/ProfileParts';
import { initials } from '@/utils/format';
import { teacherName } from '@/utils/teacherName';

// A tutor's public profile in a pop-up, so a parent can look while booking
// without leaving the page (and losing what they picked).
//   <TutorProfileModal profileId={14} onClose={...} onChoose={...} chosen={false} />
export default function TutorProfileModal({ profileId, onClose, onChoose, chosen = false, chooseDisabled = false }) {
    const [state, setState] = useState({ loading: true, tutor: null, failed: false });

    useEffect(() => {
        if (!profileId) return undefined;
        let cancelled = false;
        setState({ loading: true, tutor: null, failed: false });
        fetch(route('tutors.show', profileId), {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
            .then((json) => { if (!cancelled) setState({ loading: false, tutor: json.tutor, failed: false }); })
            .catch(() => { if (!cancelled) setState({ loading: false, tutor: null, failed: true }); });
        return () => { cancelled = true; };
    }, [profileId]);

    return (
        <Modal show={Boolean(profileId)} onClose={onClose} maxWidth="3xl">
            <div className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-h-[calc(100dvh-4rem)]">
                {state.loading && <Loading onClose={onClose} />}
                {state.failed && <Failed onClose={onClose} />}
                {state.tutor && (
                    <Body tutor={state.tutor} onClose={onClose} onChoose={onChoose} chosen={chosen} chooseDisabled={chooseDisabled} />
                )}
            </div>
        </Modal>
    );
}

function CloseButton({ onClose }) {
    return (
        <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#1c1c1c] shadow-sm backdrop-blur hover:bg-white"
        >
            <Icon name="close" className="h-5 w-5" strokeWidth={2.2} />
        </button>
    );
}

function Loading({ onClose }) {
    return (
        <div className="relative" aria-busy="true">
            <ProfileCover className="h-20 sm:h-24" />
            <CloseButton onClose={onClose} />
            <div className="animate-pulse px-5 pb-6 sm:px-6">
                <div className="relative z-10 -mt-10 h-20 w-20 rounded-3xl bg-gray-200 ring-4 ring-white sm:-mt-12 sm:h-24 sm:w-24" />
                <div className="mt-4 h-6 w-48 rounded-full bg-gray-200" />
                <div className="mt-2 h-4 w-32 rounded-full bg-gray-100" />
                <div className="mt-6 grid grid-cols-3 gap-2.5">
                    {[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl bg-gray-100" />)}
                </div>
                <div className="mt-6 h-24 rounded-2xl bg-gray-100" />
            </div>
            <p className="sr-only">Loading the tutor&rsquo;s profile</p>
        </div>
    );
}

function Failed({ onClose }) {
    return (
        <div className="relative">
            <ProfileCover className="h-20" />
            <CloseButton onClose={onClose} />
            <div className="px-6 py-8 text-center">
                <Icon name="alert" className="mx-auto h-8 w-8 text-[#B42318]" />
                <p className="mt-2 font-semibold">This profile couldn&rsquo;t be loaded.</p>
                <p className="text-sm text-gray-600">Check your connection and try again.</p>
                <Button variant="secondary" className="mt-4" onClick={onClose}>Close</Button>
            </div>
        </div>
    );
}

function Stars({ value }) {
    const filled = Math.max(0, Math.min(5, Math.round(value)));
    return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name="star" className={'h-4 w-4 ' + (i <= filled ? 'fill-[#F5B800] text-[#E0A800]' : 'text-gray-300')} strokeWidth={1.5} />
            ))}
        </span>
    );
}

function Body({ tutor, onClose, onChoose, chosen, chooseDisabled }) {
    const subjects = tutor.subjects || [];
    const reviews = tutor.reviews || [];
    const portfolio = tutor.portfolio || [];
    const rated = tutor.review_count > 0;

    return (
        <>
            {/* Cover + identity */}
            <div className="relative shrink-0">
                <ProfileCover className="h-20 sm:h-24" />
                <CloseButton onClose={onClose} />
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2 px-5 pb-4 sm:px-6">
                    {tutor.photo ? (
                        <img src={tutor.photo} alt={tutor.name} className="relative z-10 -mt-10 h-20 w-20 rounded-3xl border-2 border-black bg-white object-cover shadow-lg ring-4 ring-white sm:-mt-12 sm:h-24 sm:w-24" />
                    ) : (
                        <div className="relative z-10 -mt-10 flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-black bg-[#006B6B] text-2xl font-bold text-white shadow-lg ring-4 ring-white sm:-mt-12 sm:h-24 sm:w-24">{initials(tutor.name)}</div>
                    )}
                    <div className="min-w-0 flex-1 basis-52">
                        <h2 className="font-display text-2xl font-bold leading-tight text-[#1c1c1c]">{teacherName(tutor.name)}</h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                            <VerifiedBadge />
                            {rated ? (
                                <span className="inline-flex items-center gap-1.5"><Stars value={tutor.average_rating} />{Number(tutor.average_rating).toFixed(1)}</span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4DC] px-2.5 py-0.5 text-xs font-semibold text-[#7a5b00]">
                                    <Icon name="sparkles" className="h-3.5 w-3.5" /> New on HKAT
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Scrolling body */}
            <div className="min-h-0 flex-1 overflow-y-auto border-t border-black/10 bg-[#FBFCF7] px-5 py-5 sm:px-6">
                <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-3">
                    <StatTile icon="star" label={rated ? tutor.review_count + (tutor.review_count === 1 ? ' review' : ' reviews') : 'Not rated yet'} value={rated ? Number(tutor.average_rating).toFixed(1) : 'New'} />
                    <StatTile icon="book" label="Subjects" value={subjects.length} />
                    <StatTile icon="clock" label="Open hours / week" value={weekHourCount(tutor.availability || {}) + ' h'} />
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-6">
                        <section>
                            <SectionTitle icon="person">About</SectionTitle>
                            <p className={'whitespace-pre-line text-[15px] leading-relaxed ' + (tutor.bio ? 'text-gray-800' : 'text-gray-500')}>
                                {tutor.bio || 'This tutor hasn’t written a bio yet.'}
                            </p>
                        </section>

                        <section>
                            <SectionTitle icon="book">Subjects</SectionTitle>
                            {subjects.length
                                ? <div className="flex flex-wrap gap-1.5">{subjects.map((s) => <SubjectChip key={s}>{s}</SubjectChip>)}</div>
                                : <p className="text-sm text-gray-600">No subjects listed.</p>}
                        </section>

                        {portfolio.length > 0 && (
                            <section>
                                <SectionTitle icon="image">Portfolio</SectionTitle>
                                <div className="grid grid-cols-3 gap-2">
                                    {portfolio.slice(0, 6).map((item, i) => (
                                        <img key={item.path + i} src={item.path} alt={item.title || 'Portfolio image'} className="aspect-square w-full rounded-xl border border-black/10 object-cover" loading="lazy" />
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    <div className="min-w-0 space-y-6">
                        <section>
                            <SectionTitle icon="clock">Weekly availability</SectionTitle>
                            <WeekAvailability week={tutor.availability || {}} emptyText="This tutor hasn’t set their hours yet." />
                        </section>

                        <section>
                            <SectionTitle icon="star">Reviews</SectionTitle>
                            {reviews.length === 0 ? (
                                <p className="rounded-2xl border border-dashed border-black/20 px-4 py-4 text-sm text-gray-600">No parent reviews yet.</p>
                            ) : (
                                <ul className="space-y-2.5">
                                    {reviews.slice(0, 4).map((r, i) => (
                                        <li key={i} className="rounded-2xl border border-black/10 bg-white px-4 py-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="truncate text-sm font-semibold">{r.reviewer || 'Parent'}</span>
                                                <Stars value={r.rating} />
                                            </div>
                                            {r.comment && <p className="mt-1 text-sm leading-relaxed text-gray-700">&ldquo;{r.comment}&rdquo;</p>}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/10 bg-white px-5 py-3.5 sm:px-6">
                <Button variant="secondary" onClick={onClose}>Close</Button>
                {onChoose && (
                    chosen ? (
                        <span className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#EAF1D1] px-4 text-sm font-semibold text-[#006B6B]">
                            <Icon name="checkCircle" className="h-4 w-4" /> Chosen for this booking
                        </span>
                    ) : (
                        <Button icon="check" onClick={onChoose} disabled={chooseDisabled}>Choose {teacherName(tutor.name)}</Button>
                    )
                )}
            </div>
        </>
    );
}
