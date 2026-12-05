import { teacherName } from '@/utils/teacherName';
import { Link, router, usePage } from '@inertiajs/react';
import { highlightFocus } from '@/focus';
import { useEffect, useState } from 'react';
import NotificationBell from '@/Components/NotificationBell';
import DatabaseErrorBanner from '@/Components/DatabaseErrorBanner';
import WelcomeToast from '@/Components/WelcomeToast';
import { ConfirmHost, confirmAction } from '@/Components/ConfirmDialog';

const NAV = {
    parent: [
        { label: 'Dashboard', href: 'parent.dashboard', match: 'parent.dashboard', icon: 'grid' },
        { label: 'Book a session', short: 'Book', href: 'parent.booking.create', match: 'parent.booking.*', icon: 'calendar' },
        { label: 'Billing', href: 'parent.billing.index', match: 'parent.billing.*', icon: 'card' },
        { label: 'Progress', href: 'parent.progress.index', match: 'parent.progress.*', icon: 'chart' },
        { label: 'My Child', href: 'parent.children.index', match: 'parent.children.*', icon: 'child' },
    ],
    tutor: [
        { label: 'Dashboard', href: 'tutor.dashboard', match: 'tutor.dashboard', icon: 'grid' },
        { label: 'My Schedule', short: 'Schedule', href: 'tutor.schedule.index', match: 'tutor.schedule.*', icon: 'calendar' },
        { label: 'My Students', short: 'Students', href: 'tutor.students.index', match: 'tutor.students.*', icon: 'users' },
        { label: 'My Profile', short: 'Profile', href: 'tutor.profile.edit', match: 'tutor.profile.*', icon: 'person' },
    ],
    admin: [
        { label: 'Dashboard', href: 'admin.dashboard', match: 'admin.dashboard', icon: 'grid' },
        { label: 'Schedule', href: 'admin.schedule.index', match: 'admin.schedule.*', icon: 'calendar' },
        { label: 'Tutors', href: 'admin.tutors.index', match: 'admin.tutors.*', icon: 'users' },
        { label: 'Students', href: 'admin.students.index', match: 'admin.students.*', icon: 'person' },
        { label: 'Payments', href: 'admin.payments.index', match: 'admin.payments.*', icon: 'card' },
        { label: 'Payroll', href: 'admin.payroll.index', match: 'admin.payroll.*', icon: 'users' },
        { label: 'Sessions', href: 'admin.sessions.index', match: 'admin.sessions.*', icon: 'list' },
        { label: 'Reports', href: 'admin.reports.index', match: 'admin.reports.*', icon: 'chart' },
    ],
    default: [
        { label: 'Dashboard', href: 'dashboard', match: 'dashboard', icon: 'grid' },
    ],
};

const ICONS = {
    grid: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
    calendar: (<><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></>),
    card: (<><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19" /></>),
    chart: <path d="M5 20V12M12 20V5M19 20v-9" />,
    more: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
    users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.4c2.2.7 3.5 2.6 3.5 5.6" /></>),
    list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
    child: (<><circle cx="9" cy="7" r="3.2" /><path d="M3 20c0-3.4 2.7-5.6 6-5.6s6 2.2 6 5.6" /><circle cx="18" cy="11" r="2.2" /><path d="M15.5 20c.2-2.4 1.2-3.8 2.5-3.8s2.3 1.4 2.5 3.8" /></>),
    person: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></>),
    bell: (<><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
    mail: (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></>),
    logout: (<><path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M16 8l4 4-4 4M20 12H9" /></>),
    settings: (<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>),
};

function Icon({ name, className = 'h-6 w-6' }) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {ICONS[name]}
        </svg>
    );
}

function Logo({ className = 'h-10 w-10' }) {
    const petals = 10;
    return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
            {Array.from({ length: petals }).map((_, i) => (
                <ellipse
                    key={i}
                    cx="50"
                    cy="22"
                    rx="10"
                    ry="20"
                    fill={`hsl(${(360 / petals) * i}, 75%, 58%)`}
                    transform={`rotate(${(360 / petals) * i} 50 50)`}
                />
            ))}
            <circle cx="50" cy="50" r="18" fill="#FFD23F" />
            <circle cx="43" cy="47" r="2.2" fill="#2b2b2b" />
            <circle cx="57" cy="47" r="2.2" fill="#2b2b2b" />
            <path d="M42 55 Q50 62 58 55" stroke="#2b2b2b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
    );
}
export default function AuthenticatedLayout({ header, children }) {
    const { auth } = usePage().props;
    const user = auth?.user ?? {};
    const role = user.role ?? '';
    const [menuOpen, setMenuOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    // A notification link like ?focus=session-12 scrolls to that item and
    // highlights it, on the first load and on every later visit.
    useEffect(() => {
        let stop = highlightFocus();
        const off = router.on('navigate', (event) => {
            stop();
            stop = highlightFocus(event.detail.page.url);
        });
        return () => { stop(); off(); };
    }, []);

    // The top bar stays on screen. Once the page is scrolled it gets a bottom
    // line and hides the small welcome text, so it takes less space.
    // Two different limits (80 / 20) stop it from flickering at one spot.
    useEffect(() => {
        const onScroll = () => setScrolled((was) => (was ? window.scrollY > 20 : window.scrollY > 80));
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const links = NAV[role] ?? NAV.default;

    // Phone menu: up to 4 links, then "More" with the rest and Log out.
    const phoneLinks = links.slice(0, 4);
    const moreLinks = links.slice(4);
    const moreActive = moreLinks.some((link) => route().current(link.match));

    useEffect(() => {
        if (!moreOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && setMoreOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [moreOpen]);
    const firstName = (user.name ?? '').split(' ')[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
    const headingFont = { fontFamily: "'Playfair Display', Georgia, serif" };

    // The log out icon sits right under the menu, so ask first.
    const logOut = async () => {
        const yes = await confirmAction({
            title: 'Log out of HKAT?',
            message: 'You will need your email and password to log in again.',
            confirmLabel: 'Log out',
            cancelLabel: 'Stay',
        });
        if (yes) router.post(route('logout'));
    };

    return (
        <div className="min-h-screen bg-white">
            <aside className="group fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col md:flex overflow-hidden border-r-[1.5px] border-black bg-[#B3DFDF] transition-all duration-200 hover:w-64">
                <Link href="/" className="flex h-[72px] shrink-0 items-center gap-3 border-b border-black/20 px-3">
                    <Logo className="h-11 w-11 shrink-0" />
                    <span className="whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="block text-xl font-bold leading-none" style={headingFont}>HKAT</span>
                        <span className="block text-xs">Happy Kid Arts &amp; Tutorial</span>
                    </span>
                </Link>

                <nav className="mt-6 flex flex-col gap-2 px-3">
                    {links.map((link) => {
                        const active = route().current(link.match);
                        return (
                            <Link
                                key={link.label}
                                href={route(link.href)}
                                className={
                                    'flex items-center gap-4 whitespace-nowrap rounded-2xl px-3 py-3 text-lg text-[#1c1c1c] transition-colors ' +
                                    (active ? 'bg-[#EAF1D1] shadow-md' : 'hover:bg-white/40')
                                }
                            >
                                <Icon name={link.icon} className="h-7 w-7 shrink-0" />
                                <span className="opacity-0 transition-opacity group-hover:opacity-100">{link.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="mt-auto px-3 pb-6">
                    <button
                        type="button"
                        onClick={logOut}
                        className="flex w-full items-center gap-4 whitespace-nowrap rounded-2xl px-3 py-3 text-lg text-[#1c1c1c] transition-colors hover:bg-white/40"
                    >
                        <Icon name="logout" className="h-7 w-7 shrink-0" />
                        <span className="opacity-0 transition-opacity group-hover:opacity-100">Log out</span>
                    </button>
                </div>
            </aside>

            <div className="pb-20 md:pb-0 md:pl-[72px]">
                {/* On phones the icons get their own row above the title, so the title has the full width.
                    After scrolling, phones show only the icon row. */}
                <header
                    className={
                        'sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-white px-4 sm:flex-nowrap sm:gap-4 sm:px-8 ' +
                        (scrolled ? 'border-b border-black/20 py-2 sm:h-[72px] sm:py-0' : 'border-b-[1.5px] border-transparent pb-2 pt-3 sm:pt-6')
                    }
                >
                    <div className={'order-2 w-full min-w-0 sm:order-1 sm:w-auto sm:flex-1 ' + (scrolled ? 'hidden sm:block [&_p]:hidden' : '')}>
                        {header ?? (
                            <h1 className="text-2xl font-bold text-gray-900" style={headingFont}>
                                {greeting}{firstName ? `, ${firstName}` : ''}
                            </h1>
                        )}
                    </div>

                    <div className="order-1 flex w-full shrink-0 items-center gap-1 sm:order-2 sm:w-auto sm:gap-3">
                        <Link href="/" aria-label="HKAT home" className="mr-auto md:hidden">
                            <Logo className="h-9 w-9" />
                        </Link>
                        <NotificationBell />
                        <Link href={route('messages.index')} aria-label="Messages" className="rounded-full p-2 text-gray-900 hover:bg-[#B3DFDF]">
                            <Icon name="mail" className="h-7 w-7" />
                        </Link>
                        <Link href={route('profile.edit')} aria-label="Settings" className="rounded-full p-2 text-gray-900 hover:bg-[#B3DFDF]">
                            <Icon name="settings" className="h-7 w-7" />
                        </Link>

                        <div className="relative">
                            <button
                                type="button"
                                className="flex items-center gap-2 rounded-2xl bg-white p-1 text-left cursor-default sm:border-[1.5px] sm:border-black/60 sm:px-3 sm:py-1.5"
                                aria-label={user.name + ', ' + role}
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8FB27A] text-sm font-bold text-white">
                                    {(user.name ?? '?').charAt(0).toUpperCase()}
                                </span>
                                <span className="hidden leading-tight sm:block">
                                    <span className="block max-w-[9rem] truncate text-sm text-gray-700">{role === 'tutor' ? teacherName(user.name) : user.name}</span>
                                    <span className="inline-block rounded-full bg-[#EAF1D1] px-2 text-xs capitalize text-gray-700">{role}</span>
                                </span>
                            </button>
                        </div>
                    </div>
                </header>

                <WelcomeToast />
                <ConfirmHost />
                <DatabaseErrorBanner />
                <main>{children}</main>

                {/* Phone menu: 4 links and "More". It never scrolls sideways. */}
                {moreOpen && (
                    <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMoreOpen(false)}>
                        <div
                            role="dialog"
                            aria-label="More"
                            className="absolute inset-x-0 bottom-[64px] rounded-t-3xl border-t-[1.5px] border-black bg-white p-3 shadow-xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {moreLinks.map((link) => (
                                <Link
                                    key={link.label}
                                    href={route(link.href)}
                                    onClick={() => setMoreOpen(false)}
                                    className={'flex items-center gap-4 rounded-2xl px-4 py-3 text-lg ' + (route().current(link.match) ? 'bg-[#EAF1D1]' : 'hover:bg-gray-50')}
                                >
                                    <Icon name={link.icon} className="h-6 w-6 shrink-0" />
                                    {link.label}
                                </Link>
                            ))}
                            <button
                                type="button"
                                onClick={() => { setMoreOpen(false); logOut(); }}
                                className="flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-left text-lg text-[#B42318] hover:bg-gray-50"
                            >
                                <Icon name="logout" className="h-6 w-6 shrink-0" />
                                Log out
                            </button>
                        </div>
                    </div>
                )}

                <nav className="fixed inset-x-0 bottom-0 z-50 flex h-16 border-t-[1.5px] border-black bg-[#B3DFDF] md:hidden" aria-label="Main menu">
                    {phoneLinks.map((link) => {
                        const active = route().current(link.match);
                        return (
                            <Link
                                key={link.label}
                                href={route(link.href)}
                                aria-current={active ? 'page' : undefined}
                                className={'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] text-[#1c1c1c] ' + (active ? 'bg-[#EAF1D1] font-semibold' : '')}
                            >
                                <Icon name={link.icon} className="h-6 w-6 shrink-0" />
                                <span className="w-full truncate text-center">{link.short || link.label}</span>
                            </Link>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => setMoreOpen((v) => !v)}
                        aria-expanded={moreOpen}
                        className={'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] text-[#1c1c1c] ' + (moreOpen || moreActive ? 'bg-[#EAF1D1] font-semibold' : '')}
                    >
                        <Icon name="more" className="h-6 w-6 shrink-0" />
                        <span>More</span>
                    </button>
                </nav>
            </div>
        </div>
    );
}