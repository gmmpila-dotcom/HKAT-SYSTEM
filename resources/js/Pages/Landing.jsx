import { Head, Link, usePage } from '@inertiajs/react';
import HkatLogo from '@/Components/HkatLogo';
import Icon from '@/Components/Icon';
import PublicLayout, { PillButton } from '@/Layouts/PublicLayout';

/**
 * Happy Kid Arts and Tutorials — public landing page.
 * Footer help links open pop-ups instead of separate pages.
 */

const ART_SERVICES = [
    { name: 'Drawing and Painting Lessons', icon: 'brush' },
    { name: 'Mural Painting', icon: 'mural' },
    { name: 'Costume Making', icon: 'shirt' },
    { name: 'Art Party Painting', icon: 'party' },
    { name: 'Face Painting for Events', icon: 'smile' },
    { name: 'Art Lessons', icon: 'palette' },
    { name: 'Commission Painting', icon: 'frame' },
    { name: 'Props Making for Stage Designs', icon: 'theater' },
    { name: 'Digital Arts', icon: 'monitor' },
];

const ACADEMIC_SERVICES = [
    { name: 'Regular Academic Tutoring', icon: 'book' },
    { name: 'Entrance Examination Review', icon: 'graduate' },
    { name: 'Examination Review', icon: 'exam' },
];

const STEPS = [
    { n: '01', img: '/images/how/step-1.png', title: 'Book your session', text: "Tell us your goals and we'll match a private tutor to your child's level, personality and pace." },
    { n: '02', img: '/images/how/step-2.png', title: 'Meet your tutor', text: 'A relaxed first lesson with zero commitment. Keep the tutor you love, or switch for free anytime.' },
    { n: '03', img: '/images/how/step-3.png', title: 'Watch grades grow', text: 'A personalized plan, weekly lessons and progress you can actually see term after term.' },
];

const WHY_US = [
    { title: "All-in-one for kids' development", icon: 'layers', text: "Art skills and academic tutoring under one roof, so you're not juggling separate providers." },
    { title: 'Fun beyond lessons', icon: 'party', text: 'Art Party Painting events turn birthdays and celebrations into a creative experience, not just a class.' },
    { title: 'Flexible format', icon: 'video', text: 'Online or face-to-face, to fit different schedules and comfort levels.' },
    { title: 'Builds confidence through creativity', icon: 'sparkles', text: 'Kids express themselves through art while building the study habits that help them in school.' },
];

export default function Landing({ stats = {} }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const subjectCount = ART_SERVICES.length + ACADEMIC_SERVICES.length;

    return (
        <>
            <Head title="Happy Kid Arts and Tutorials" />

            <PublicLayout>
                {/* ---------- HERO ---------- */}
                <section id="top" className="relative overflow-hidden">
                    {/* Studio photo, softly blurred behind a cream wash */}
                    <img src="/images/landing-hero.jpg" alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-md" />
                    <div className="absolute inset-0 bg-gradient-to-br from-white via-white/90 to-[#EAF1D1]/85" />

                    <div className="relative mx-auto grid grid-cols-1 max-w-7xl items-center gap-12 px-4 pb-8 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pb-12 lg:pt-20">
                        <div className="text-center lg:text-left">
                            <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                                <span className="rounded-full border border-black/15 bg-white px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#1c1c1c] sm:text-xs">
                                    Your neighborhood art studio
                                </span>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#006B6B]/20 bg-[#B3DFDF]/50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#006B6B] sm:text-xs">
                                    <Icon name="sparkles" className="h-3.5 w-3.5" /> Arts &amp; academics
                                </span>
                            </div>

                            <h1 className="font-display mt-6 text-[2.6rem] font-bold leading-[1.04] text-[#1c1c1c] sm:text-6xl lg:text-[4.1rem]">
                                Where creativity
                                <br />
                                meets <span className="italic text-[#006B6B]">learning.</span>
                            </h1>

                            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[#3c3c3c] lg:mx-0">
                                Book art lessons and school tutoring for your child. Pay, chat with tutors and follow
                                their progress, all in one place.
                            </p>

                            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                                <Link
                                    href={user ? route('dashboard') : route('register')}
                                    className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#0b8585] to-[#006B6B] px-7 text-base font-bold text-white shadow-[0_14px_30px_-12px_rgba(0,107,107,0.9)] transition hover:from-[#097777] hover:to-[#005555] sm:w-auto"
                                >
                                    <Icon name={user ? 'grid' : 'calendarPlus'} className="h-5 w-5" />
                                    {user ? 'Go to my dashboard' : 'Book a session'}
                                    <Icon name="arrowRight" className="h-5 w-5" />
                                </Link>
                                <Link
                                    href="/tutors"
                                    className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border border-black/10 bg-white px-7 text-base font-bold text-[#1c1c1c] shadow-sm transition hover:shadow-md sm:w-auto"
                                >
                                    <Icon name="users" className="h-5 w-5" />
                                    Find a tutor
                                </Link>
                            </div>

                            <ul className="mx-auto mt-10 grid max-w-xl grid-cols-3 lg:mx-0">
                                {[
                                    { icon: 'palette', title: 'Create', text: 'Art classes' },
                                    { icon: 'book', title: 'Learn', text: 'Academic tutoring' },
                                    { icon: 'trend', title: 'Grow', text: 'Progress & photos' },
                                ].map((item, i) => (
                                    <li key={item.title} className={'flex flex-col items-center gap-2 px-2 text-center sm:flex-row sm:text-left lg:px-0 ' + (i > 0 ? 'border-l border-black/10 sm:pl-4' : 'sm:pr-4')}>
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#B3DFDF]/60 text-[#006B6B]">
                                            <Icon name={item.icon} className="h-5 w-5" />
                                        </span>
                                        <span className="leading-tight">
                                            <span className="block font-bold text-[#1c1c1c]">{item.title}</span>
                                            <span className="block text-xs text-gray-600 sm:text-sm">{item.text}</span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* The studio photo, with a soft glow, a slow ring and two small info cards. */}
                        <HeroPhoto tutors={stats.tutors ?? 0} rating={stats.rating} />
                    </div>

                    {/* Stats strip (real numbers from the database) */}
                    <div className="relative mx-auto max-w-7xl px-4 pb-12 sm:px-6 md:pb-16">
                        <dl className="grid grid-cols-2 gap-y-6 rounded-3xl border border-black/10 bg-white/95 p-5 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)] backdrop-blur sm:p-6 lg:grid-cols-4 lg:p-8">
                            {[
                                { icon: 'users', value: stats.tutors ?? 0, label: 'Verified tutors' },
                                { icon: 'checkCircle', value: stats.lessons ?? 0, label: 'Lessons completed' },
                                { icon: 'palette', value: subjectCount, label: 'Services offered' },
                                { icon: 'star', value: stats.rating ? stats.rating.toFixed(1) : 'New', label: stats.rating ? `Parent rating (${stats.reviews})` : 'Parent rating' },
                            ].map((stat, i) => (
                                <div
                                    key={stat.label}
                                    className={
                                        'flex items-center gap-3 px-2 sm:gap-4 sm:px-4 lg:px-6 ' +
                                        (i % 2 === 1 ? 'border-l border-black/10 ' : '') +
                                        (i === 2 ? 'lg:border-l lg:border-black/10' : '')
                                    }
                                >
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-[#EAF1D1] text-[#006B6B] sm:h-14 sm:w-14">
                                        <Icon name={stat.icon} className="h-6 w-6" />
                                    </span>
                                    <div className="min-w-0">
                                        <dd className="font-display text-2xl font-bold leading-none text-[#1c1c1c] sm:text-3xl">{stat.value}</dd>
                                        <dt className="mt-1 text-xs text-gray-600 sm:text-sm">{stat.label}</dt>
                                    </div>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                {/* ---------- SERVICES ---------- */}
                <section id="services" className="mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 md:pt-16">
                    <SectionHeading eyebrow="What we offer" subtitle="Creative arts and school subjects, taught one-on-one or in small groups.">
                        Our Services
                    </SectionHeading>

                    <ServiceGroup title="Arts & Creative Services" bg="bg-[#A9D9D9]" items={ART_SERVICES} cols="grid-cols-2 lg:grid-cols-3" />
                </section>

                <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 md:pb-16">
                    <ServiceGroup
                        title="Academic Tutorial Services (Pre-Kindergarten to High School)"
                        bg="bg-[#E4EDCE]"
                        items={ACADEMIC_SERVICES}
                        cols="grid-cols-1 min-[480px]:grid-cols-3"
                    />
                </section>

                {/* ---------- HOW IT WORKS ---------- */}
                <section id="how-it-works" className="bg-[#EAF2D7] py-14 md:py-20">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <SectionHeading eyebrow="Simple steps" subtitle="Meet your tutor in just a few steps.">How it works</SectionHeading>

                        <ol className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-6 md:gap-8">
                            {STEPS.map((step) => (
                                <li key={step.n} className="flex flex-col items-center text-center">
                                    <img src={step.img} alt="" className="h-36 w-auto max-w-full object-contain sm:h-40 md:h-52" />
                                    <span className="mt-5 flex h-10 w-10 items-center justify-center rounded-full border border-black/70 bg-white text-sm font-semibold">
                                        {step.n}
                                    </span>
                                    <h3 className="font-display mt-4 text-xl md:text-2xl">{step.title}</h3>
                                    <p className="mt-2 max-w-xs text-[15px] leading-relaxed">{step.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* ---------- ABOUT US ---------- */}
                <section id="about" className="py-14 md:py-20">
                    <div className="mx-auto max-w-4xl px-4 sm:px-6">
                        <SectionHeading eyebrow="Who we are">About Us</SectionHeading>
                        <p className="-mt-4 text-center leading-relaxed text-[#333]">
                            Finding the right tutor can make learning easier, more comfortable, and more effective.
                            Happy Kid Arts and Tutorials (HKAT) is a tutor-finding platform created to connect students
                            with tutors based on their academic needs, preferred subjects, availability, and learning
                            preferences. Our platform provides students with an organized way to discover tutors,
                            explore their profiles, and view their qualifications.
                        </p>
                    </div>

                    <div className="mx-auto mt-10 grid grid-cols-1 max-w-6xl gap-6 px-4 sm:px-6 md:grid-cols-2 md:gap-8">
                        <AboutCard title="Our Mission" icon="target">
                            Our mission is to make finding academic support simple, convenient, and accessible for
                            students. We aim to provide a platform where students can easily discover suitable tutors
                            without having to rely solely on personal recommendations or search through multiple
                            sources. By bringing students and tutors together in one platform, we hope to create a
                            more organized and supportive learning community.
                        </AboutCard>
                        <AboutCard title="Our Vision" icon="sparkles">
                            Our vision is to build a connected learning community where students can easily access the
                            academic support they need and tutors can share their knowledge with learners who need it.
                            We envision a platform where finding a tutor is not difficult or time-consuming, allowing
                            students to focus more on learning and achieving their academic goals.
                        </AboutCard>
                    </div>
                </section>

                {/* ---------- WHY CHOOSE US ---------- */}
                <section id="why-us" className="bg-[#E4EDCE] py-14 md:py-20">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <SectionHeading eyebrow="The HKAT difference">Why choose us?</SectionHeading>

                        <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-2 md:grid-cols-[1fr_200px_1fr] md:gap-x-8 md:gap-y-10 lg:grid-cols-[1fr_240px_1fr]">
                            {WHY_US.map((item, i) => (
                                <div
                                    key={item.title}
                                    className={
                                        'flex gap-4 rounded-3xl border border-black/40 bg-white/80 p-5 shadow-sm ' +
                                        // Desktop: two on the left, logo in the middle, two on the right.
                                        (i % 2 === 0 ? 'md:col-start-1 ' : 'md:col-start-3 ') +
                                        (i < 2 ? 'md:row-start-1' : 'md:row-start-2')
                                    }
                                >
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#A9D9D9] text-[#1c1c1c]">
                                        <Icon name={item.icon} className="h-6 w-6" />
                                    </span>
                                    <div>
                                        <h3 className="font-display text-lg font-bold leading-snug">{item.title}</h3>
                                        <p className="mt-1.5 text-sm leading-relaxed text-[#333]">{item.text}</p>
                                    </div>
                                </div>
                            ))}

                            <div className="hidden items-center justify-center md:col-start-2 md:row-span-2 md:row-start-1 md:flex">
                                <div className="rounded-full p-6" style={{ background: 'radial-gradient(circle, rgba(170,185,230,0.55) 0%, rgba(170,185,230,0) 70%)' }}>
                                    <HkatLogo className="h-36 w-36 lg:h-44 lg:w-44" />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ---------- CTA ---------- */}
                <section className="px-4 py-14 sm:px-6 md:py-20">
                    <div className="mx-auto max-w-5xl rounded-[40px] bg-[#A9D9D9] px-6 py-12 text-center sm:px-12 md:rounded-[50%] md:px-28 md:py-24">
                        <h2 className="font-display text-2xl font-semibold md:text-3xl">Start Your Learning Journey</h2>
                        <p className="mx-auto mt-4 max-w-2xl text-[#333]">
                            Whether you need help understanding a difficult topic, preparing for an upcoming
                            assessment, or simply want to improve your skills, the right tutor can make a difference.
                        </p>
                        <p className="mx-auto mt-3 max-w-2xl text-[#333]">
                            Explore available tutors and find someone who matches your academic needs and preferences.
                        </p>
                        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <PillButton href={user ? route('dashboard') : route('register')} variant="white" className="w-full px-8 py-3 text-base sm:w-auto">
                                {user ? 'Go to my dashboard' : 'Create a free account'} <Icon name="arrowRight" className="h-4 w-4" />
                            </PillButton>
                            {!user && (
                                <Link href={route('login')} className="text-sm font-semibold text-[#1c1c1c] underline-offset-4 hover:underline">
                                    I already have an account
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

            </PublicLayout>
        </>
    );
}


function SectionHeading({ children, eyebrow, subtitle }) {
    return (
        <div className="mb-10 text-center md:mb-12">
            {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#006B6B]">{eyebrow}</p>}
            <h2 className="font-display mt-2 text-3xl italic text-[#20261d] md:text-[2.75rem]">{children}</h2>
            {subtitle && <p className="mt-3 text-[#4b4b4b]">{subtitle}</p>}
        </div>
    );
}

function ServiceGroup({ title, bg, items, cols }) {
    return (
        <div className={`rounded-[32px] px-4 py-8 shadow-sm sm:px-8 md:rounded-[48px] md:px-14 md:py-12 ${bg}`}>
            <h3 className="font-display mb-6 text-center text-lg font-semibold md:mb-8 md:text-xl">{title}</h3>
            <ul className={`grid gap-3 sm:gap-5 ${cols}`}>
                {items.map((service) => (
                    <li
                        key={service.name}
                        className="flex flex-col items-center gap-3 rounded-2xl border border-black/70 bg-white px-3 py-5 text-center text-sm font-medium shadow-[0_3px_0_rgba(0,0,0,0.15)] transition-transform hover:-translate-y-0.5 sm:px-5 sm:py-6 sm:text-base"
                    >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF2D7] text-[#25311f]">
                            <Icon name={service.icon} className="h-6 w-6" />
                        </span>
                        {service.name}
                    </li>
                ))}
            </ul>
        </div>
    );
}



function AboutCard({ title, icon, children }) {
    return (
        <div className="rounded-[28px] border border-black/40 bg-[#A9D9D9] px-6 py-7 shadow-sm md:rounded-[32px] md:px-8 md:py-9">
            <span className="inline-flex items-center gap-2 rounded-full border border-black/70 bg-white px-4 py-1 text-sm font-semibold">
                <Icon name={icon} className="h-4 w-4" />
                {title}
            </span>
            <p className="mt-5 text-[15px] leading-relaxed text-[#2b2b2b]">{children}</p>
        </div>
    );
}

// The round studio photo on the right of the hero. The info cards float gently
// (they stay still for people who turn off motion) and hide on very small phones.
function HeroPhoto({ tutors, rating }) {
    return (
        <div className="relative mx-auto w-full max-w-[320px] py-4 sm:max-w-[430px] lg:max-w-[520px]">
            <div className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(179,223,223,0.95)_0%,rgba(234,241,209,0.6)_45%,transparent_70%)] blur-2xl" aria-hidden="true" />
            <div className="absolute inset-1 rounded-full border-2 border-dashed border-[#006B6B]/25 motion-safe:animate-[spin_80s_linear_infinite] sm:-inset-1" aria-hidden="true" />

            <div className="relative rounded-full bg-white p-2.5 shadow-[0_35px_70px_-30px_rgba(0,80,80,0.6)] sm:p-3">
                <img
                    src="/images/landing-hero2.jpg"
                    alt="Kids painting and studying at Happy Kid Arts and Tutorials"
                    className="aspect-square w-full rounded-full object-cover"
                    width="520"
                    height="520"
                    fetchpriority="high"
                />
            </div>

            <span className="absolute right-[4%] top-[2%] flex h-14 w-14 items-center justify-center rounded-full border border-black/5 bg-white shadow-lg sm:h-[72px] sm:w-[72px]" aria-hidden="true">
                <HkatLogo className="h-10 w-10 sm:h-12 sm:w-12" />
            </span>

            <div className="hkat-float absolute -left-3 top-[20%] hidden items-center gap-3 rounded-2xl border border-black/5 bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] backdrop-blur min-[400px]:flex sm:-left-10">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF1D1] text-[#006B6B]">
                    <Icon name="palette" className="h-5 w-5" />
                </span>
                <span className="leading-tight">
                    <span className="block text-sm font-bold text-[#1c1c1c]">Art &amp; tutoring</span>
                    <span className="block text-xs text-gray-600">Lessons for every kid</span>
                </span>
            </div>

            <div className="hkat-float-late absolute -right-3 bottom-[16%] hidden items-center gap-3 rounded-2xl border border-black/5 bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] backdrop-blur min-[400px]:flex sm:-right-8">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b8585] to-[#006B6B] text-white">
                    <Icon name={rating ? 'star' : 'shield'} className="h-5 w-5" />
                </span>
                <span className="leading-tight">
                    <span className="block text-sm font-bold text-[#1c1c1c]">
                        {rating ? rating.toFixed(1) + ' parent rating' : tutors + ' verified ' + (tutors === 1 ? 'tutor' : 'tutors')}
                    </span>
                    <span className="block text-xs text-gray-600">{rating ? 'From real reviews' : 'Checked by our studio'}</span>
                </span>
            </div>
        </div>
    );
}
