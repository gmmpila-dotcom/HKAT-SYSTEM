import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import WeekAvailability, { weekHourCount } from '@/Components/WeekAvailability';
import { CredentialTimeline, ProfileCard, ProfileCover, SectionTitle, StatTile, SubjectChip, VerifiedBadge } from '@/Components/ProfileParts';
import { teacherName } from '@/utils/teacherName';
import { initials } from '@/utils/format';
import { Head, usePage } from '@inertiajs/react';

function monthYear(value) {
    return new Date(value).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'Asia/Manila' });
}

function experienceText(value) {
    const text = String(value ?? '').trim();
    if (!text) return '';
    if (/^\d+(\.\d+)?\+?$/.test(text)) return text + (text === '1' ? ' year' : ' years') + ' of experience';
    if (/\byears?\b/i.test(text)) return /experience/i.test(text) ? text : text + ' of experience';
    return 'Experience: ' + text;
}

function Stars({ value, className = 'h-5 w-5' }) {
    const filled = Math.max(0, Math.min(5, Math.round(value)));
    return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name="star" className={className + (i <= filled ? ' fill-[#F5B800] text-[#E0A800]' : ' text-gray-300')} strokeWidth={1.5} />
            ))}
        </span>
    );
}

function Panel(props) {
    return <ProfileCard {...props} bodyClass="" />;
}

// Parents (and admins) see a verified tutor's public profile here.
export default function TutorProfile({ tutor }) {
    const user = usePage().props.auth?.user;
    const isParent = user?.role === 'parent';
    const isAdmin = user?.role === 'admin';
    const first = (tutor.name || '').split(' ')[0];
    const subjects = tutor.subjects || [];
    const reviews = tutor.reviews || [];
    const portfolio = tutor.portfolio || [];
    const credentials = tutor.credentials || null; // only sent to admins
    const back = isAdmin
        ? { href: route('admin.tutors.index'), label: 'Back to tutors' }
        : { href: route('parent.booking.create'), label: 'Back to booking' };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">{teacherName(tutor.name)}</h1>
                    <p className="text-gray-700">Tutor profile</p>
                </div>
            }
        >
            <Head title={teacherName(tutor.name) + ' - Tutor profile'} />

            <div className="space-y-6 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <Button href={back.href} variant="secondary" size="sm">
                    <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} /> {back.label}
                </Button>

                <section className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
                    <ProfileCover />
                    <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                        <div className="relative flex flex-wrap items-end gap-x-5 gap-y-3">
                            {tutor.photo ? (
                                <img src={tutor.photo} alt={tutor.name} className="relative z-10 -mt-14 h-28 w-28 shrink-0 rounded-3xl border-2 border-black bg-white object-cover shadow-lg ring-4 ring-white sm:-mt-16 sm:h-32 sm:w-32" />
                            ) : (
                                <div className="relative z-10 -mt-14 flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-2 border-black bg-[#006B6B] text-4xl font-bold text-white shadow-lg ring-4 ring-white sm:-mt-16 sm:h-32 sm:w-32">{initials(tutor.name)}</div>
                            )}
                            <div className="min-w-0 flex-1 basis-56 pt-3 sm:pb-1">
                                <h2 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{teacherName(tutor.name)}</h2>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                                    <VerifiedBadge />
                                    {tutor.review_count > 0 ? (
                                        <>
                                            <Stars value={tutor.average_rating} className="h-4 w-4" />
                                            {Number(tutor.average_rating).toFixed(1)} ({tutor.review_count} {tutor.review_count === 1 ? 'review' : 'reviews'})
                                        </>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF4DC] px-2.5 py-0.5 text-xs font-semibold text-[#7a5b00]">
                                            <Icon name="sparkles" className="h-3.5 w-3.5" /> New on HKAT
                                        </span>
                                    )}
                                </div>
                            </div>
                            {isParent && (
                                <div className="pb-1">
                                    <Button href={route('parent.booking.create')} icon="calendarPlus" size="lg">Book with {first}</Button>
                                </div>
                            )}
                        </div>
                        <div className="mt-5 grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-3">
                            <StatTile icon="star" label={tutor.review_count > 0 ? tutor.review_count + (tutor.review_count === 1 ? ' review' : ' reviews') : 'Not rated yet'} value={tutor.review_count > 0 ? Number(tutor.average_rating).toFixed(1) : 'New'} />
                            <StatTile icon="book" label="Subjects" value={subjects.length} />
                            <StatTile icon="clock" label="Open hours / week" value={weekHourCount(tutor.availability || {}) + ' h'} />
                        </div>
                        {subjects.length > 0 && (
                            <div className="mt-5 rounded-2xl border border-black/10 bg-[#FBFCF7] p-4">
                                <SectionTitle icon="book">Subjects</SectionTitle>
                                <div className="flex flex-wrap gap-1.5">
                                    {subjects.map((s) => <SubjectChip key={s}>{s}</SubjectChip>)}
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                    <div className="min-w-0 space-y-6 lg:col-span-3">
                        <Panel title="About" icon="person">
                            <p className={'whitespace-pre-line p-5 text-[15px] leading-relaxed sm:p-6 ' + (tutor.bio ? 'text-gray-800' : 'text-gray-500')}>{tutor.bio || 'This tutor has not added a bio yet.'}</p>
                        </Panel>

                        {credentials && (
                            <Panel title="Certifications & experience" subtitle="Visible to the studio only" icon="graduate">
                                {tutor.years_experience && (
                                    <p className="flex items-center gap-2 border-b border-black/10 bg-[#FBFCF7] px-5 py-2.5 text-sm font-semibold text-[#2F4A22] sm:px-6">
                                        <Icon name="trend" className="h-4 w-4" /> {experienceText(tutor.years_experience)}
                                    </p>
                                )}
                                <div className="p-5 sm:p-6">
                                    <CredentialTimeline items={credentials} emptyText="Nothing listed yet." />
                                </div>
                            </Panel>
                        )}

                        <Panel title="Portfolio" icon="image">
                            <div className="grid grid-cols-2 gap-3 p-5 sm:gap-4 sm:p-6 lg:grid-cols-3">
                                {portfolio.length === 0 && <p className="col-span-2 rounded-2xl border border-dashed border-black/20 px-4 py-5 text-center text-sm text-gray-600 lg:col-span-3">No portfolio images yet.</p>}
                                {portfolio.map((item, i) => (
                                    <figure key={item.path + i} className="overflow-hidden rounded-2xl border border-black/15 bg-white shadow-sm">
                                        <img src={item.path} alt={item.title || 'Portfolio image'} className="aspect-[4/3] w-full object-cover" />
                                        <figcaption className="p-2 text-sm">
                                            <span className="block truncate font-semibold">{item.title || 'Untitled'}</span>
                                            {item.tag && <span className="block truncate text-xs text-gray-600">{item.tag}</span>}
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        </Panel>
                    </div>

                    <div className="min-w-0 space-y-6 lg:col-span-2">
                        <Panel title="Availability" subtitle={`${weekHourCount(tutor.availability || {})} open hours each week`} icon="clock">
                            <div className="p-4 sm:p-5">
                                <WeekAvailability week={tutor.availability || {}} emptyText="This tutor hasn't set their hours yet." />
                            </div>
                        </Panel>

                        <Panel title="Reviews" subtitle={tutor.review_count + ' parent ' + (tutor.review_count === 1 ? 'review' : 'reviews')} icon="star">
                            <div className="border-b border-black/10 bg-[#FBFCF7] px-5 py-4 sm:px-6">
                                {tutor.review_count > 0 ? (
                                    <div className="flex items-center gap-4">
                                        <span className="font-display text-4xl font-bold">{Number(tutor.average_rating).toFixed(1)}</span>
                                        <div><Stars value={tutor.average_rating} /><div className="text-sm text-gray-700">Based on verified bookings</div></div>
                                    </div>
                                ) : (
                                    <p className="text-gray-700">No parent reviews yet.</p>
                                )}
                            </div>
                            {reviews.map((r, i) => (
                                <div key={i} className="border-b border-black/10 px-5 py-4 last:border-b-0 sm:px-6">
                                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                                        <span className="font-display text-lg font-semibold">{r.reviewer || 'Parent'}</span>
                                        <span className="text-sm text-gray-600">{monthYear(r.created_at)}</span>
                                    </div>
                                    <div className="flex items-center gap-2"><Stars value={r.rating} className="h-4 w-4" /><span className="text-sm">{r.rating}.0</span></div>
                                    {r.comment && <p className="mt-1 text-gray-800">&ldquo;{r.comment}&rdquo;</p>}
                                </div>
                            ))}
                        </Panel>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
