import { Link } from '@inertiajs/react';
import BrandMark from '@/Components/BrandMark';
import DatabaseErrorBanner from '@/Components/DatabaseErrorBanner';
import Icon from '@/Components/Icon';

const POINTS = [
    { icon: 'palette', title: 'Arts & academics', text: 'One account' },
    { icon: 'calendar', title: 'Easy booking', text: 'Online or onsite' },
    { icon: 'trend', title: 'Real progress', text: 'Notes and photos' },
];

// Shell for every sign-in page (log in, sign up, password reset, verify email).
// Large screens: studio photo on the left (pinned, it never scrolls) with a curved edge,
// and a compact form on the right that fits a laptop screen without scrolling.
// Phones and tablets: the form alone, with the brand on top.
export default function GuestLayout({ title, subtitle, children, footer, note }) {
    return (
        <div className="font-body relative min-h-screen bg-[#FBF4DC] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {/* Photo panel */}
            <aside className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:self-start">
                <img src="/images/landing-hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
                {/* Teal wash so white text reads well on the photo. */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#004d4d]/90 via-[#006B6B]/75 to-[#006B6B]/55" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#003d3d]/50 to-transparent" />

                <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
                    <div>
                        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#B3DFDF]">
                            <span className="h-px w-10 bg-[#B3DFDF]/70" />
                            Happy Kid Arts &amp; Tutorials
                            <span className="h-px w-10 bg-[#B3DFDF]/70" />
                        </p>
                        <h2 className="font-display mt-6 max-w-lg text-5xl font-semibold italic leading-[1.08] text-white xl:text-6xl">
                            Where creativity <span className="text-[#B3DFDF]">meets learning.</span>
                        </h2>
                        <p className="mt-6 max-w-md text-lg leading-relaxed text-white/90">
                            Art lessons and school tutoring for kids, with booking, billing and progress in one calm place.
                        </p>

                        <ul className="mt-10 flex flex-wrap gap-y-4">
                            {POINTS.map((point, i) => (
                                <li key={point.title} className={'flex flex-col gap-2 pr-6 ' + (i > 0 ? 'border-l border-white/25 pl-6' : '')}>
                                    <Icon name={point.icon} className="h-6 w-6 text-[#B3DFDF]" />
                                    <span className="font-semibold text-white">{point.title}</span>
                                    <span className="-mt-1.5 text-sm text-white/75">{point.text}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="text-sm text-white/70">&copy; {new Date().getFullYear()} Happy Kid Arts and Tutorials</p>
                </div>

                {/* Curved edge into the form side */}
                <svg className="absolute inset-y-0 -right-px z-20 h-full w-16 xl:w-24" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M100 0 C 20 250, 20 750, 100 1000 L100 1000 L100 0 Z" fill="#FBF4DC" />
                    <path d="M100 0 C 20 250, 20 750, 100 1000" fill="none" stroke="#006B6B" strokeOpacity="0.35" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
            </aside>

            {/* Form side */}
            <main className="relative flex min-h-screen flex-col overflow-hidden px-4 sm:px-8">
                {/* Soft aqua rays in the corner */}
                <svg className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] opacity-60" viewBox="0 0 200 200" aria-hidden="true">
                    {Array.from({ length: 28 }).map((_, i) => {
                        const angle = (Math.PI * 2 * i) / 28;
                        return (
                            <line key={i} x1={100 + Math.cos(angle) * 30} y1={100 + Math.sin(angle) * 30} x2={100 + Math.cos(angle) * 100} y2={100 + Math.sin(angle) * 100} stroke="#7FCFCF" strokeOpacity="0.45" strokeWidth="0.6" />
                        );
                    })}
                </svg>
                <div className="pointer-events-none absolute -bottom-32 left-1/2 h-64 w-[140%] -translate-x-1/2 rounded-[50%] bg-[#B3DFDF]/30" aria-hidden="true" />

                <Link
                    href="/"
                    className="absolute left-4 top-4 z-20 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-black/10 bg-white px-3.5 text-sm font-semibold text-[#1c1c1c] shadow-sm transition hover:shadow-md sm:left-6 sm:top-5"
                >
                    <Icon name="arrowLeft" className="h-4 w-4" />
                    Back
                </Link>

                <div className="relative z-10 flex flex-1 items-center justify-center pb-8 pt-16 lg:py-6">
                    <div className="w-full max-w-[460px]">
                        <Link href="/" aria-label="Happy Kid Arts and Tutorials home" className="mx-auto block w-fit">
                            <BrandMark variant="stack" compact tagline="Parent & tutor sign in" />
                        </Link>

                        {(title || subtitle) && (
                            <div className="mt-5 text-center">
                                {title && <h1 className="font-display text-[1.75rem] font-bold leading-tight text-[#1c1c1c] sm:text-[2rem]">{title}</h1>}
                                {subtitle && <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-gray-600">{subtitle}</p>}
                            </div>
                        )}

                        <div className="mt-5">
                            <DatabaseErrorBanner />
                            {children}
                        </div>

                        {footer && <div className="mt-4 text-center text-sm">{footer}</div>}

                        {note && (
                            <div className="mt-5">
                                <p className="flex items-center gap-3 text-sm font-medium text-gray-700">
                                    <span className="h-px flex-1 bg-black/10" />
                                    <Icon name="lock" className="h-4 w-4" />
                                    {note}
                                    <span className="h-px flex-1 bg-black/10" />
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
