import { teacherName } from '@/utils/teacherName';
import { Link, router, usePage } from '@inertiajs/react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { highlightFocus } from '@/focus';
import { useEffect, useState } from 'react';
import NotificationBell from '@/Components/NotificationBell';
import DatabaseErrorBanner from '@/Components/DatabaseErrorBanner';
import FlashToast from '@/Components/FlashToast';
import BrandMark from '@/Components/BrandMark';
import HkatLogo from '@/Components/HkatLogo';
import Icon from '@/Components/Icon';
import { ConfirmHost, confirmAction } from '@/Components/ConfirmDialog';

const NAV = {
    parent: [
        { label: 'Dashboard', href: 'parent.dashboard', match: 'parent.dashboard', icon: 'grid' },
        { label: 'Book a session', short: 'Book', href: 'parent.booking.create', match: 'parent.booking.*', icon: 'calendarPlus' },
        { label: 'Billing', href: 'parent.billing.index', match: 'parent.billing.*', icon: 'card' },
        { label: 'Progress', href: 'parent.progress.index', match: 'parent.progress.*', icon: 'trend' },
        { label: 'My Children', short: 'Children', href: 'parent.children.index', match: 'parent.children.*', icon: 'child' },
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
        { label: 'Sessions', href: 'admin.sessions.index', match: 'admin.sessions.*', icon: 'clipboard' },
        { label: 'Tutors', href: 'admin.tutors.index', match: 'admin.tutors.*', icon: 'users' },
        { label: 'Students', href: 'admin.students.index', match: 'admin.students.*', icon: 'child' },
        { label: 'Payments', href: 'admin.payments.index', match: 'admin.payments.*', icon: 'card' },
        { label: 'Payroll', href: 'admin.payroll.index', match: 'admin.payroll.*', icon: 'wallet' },
        { label: 'Reports', href: 'admin.reports.index', match: 'admin.reports.*', icon: 'chart' },
    ],
    default: [
        { label: 'Dashboard', href: 'dashboard', match: 'dashboard', icon: 'grid' },
    ],
};

const linkRoute = (link) => route(link.href);
const SIDEBAR_KEY = 'hkat.sidebar';

// Folded by default on tablets (narrow screens), open on laptops, unless the user chose.
function readCollapsed() {
    try {
        const saved = window.localStorage.getItem(SIDEBAR_KEY);
        if (saved) return saved === 'closed';
    } catch { /* storage blocked */ }
    return typeof window !== 'undefined' && window.innerWidth < 1100;
}

// One sidebar entry: an icon tile, plus the label when the sidebar is open.
function SideLink({ link, collapsed }) {
    const active = route().current(link.match);
    return (
        <Link
            href={linkRoute(link)}
            title={collapsed ? link.label : undefined}
            aria-label={collapsed ? link.label : undefined}
            aria-current={active ? 'page' : undefined}
            className={
                'group relative flex items-center gap-3 rounded-2xl text-[15px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] ' +
                (collapsed ? 'p-1 ' : 'px-2 py-1.5 ') +
                (active
                    ? (collapsed ? '' : 'bg-[#FBF4DC] font-semibold text-[#0f2a2a] shadow-[0_4px_14px_-8px_rgba(0,80,80,0.6)]')
                    : 'text-[#14403f] hover:bg-white/45')
            }
        >
            {active && (
                <span
                    className={'absolute top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-[#006B6B] ' + (collapsed ? '-left-[17px]' : '-left-3')}
                    aria-hidden="true"
                />
            )}
            <span
                className={
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-150 ' +
                    (active
                        ? 'border-transparent bg-gradient-to-br from-[#0b8585] to-[#006B6B] text-white shadow-[0_8px_16px_-8px_rgba(0,107,107,0.95)]'
                        : 'border-white/70 bg-white/55 text-[#006B6B] group-hover:-translate-y-px group-hover:border-[#8FB27A]/50 group-hover:bg-[#EAF1D1] group-hover:shadow-sm')
                }
            >
                <Icon name={link.icon} className="h-5 w-5" />
            </span>
            {!collapsed && <span className="truncate">{link.label}</span>}
        </Link>
    );
}

export default function AuthenticatedLayout({ header, children }) {
    const { auth } = usePage().props;
    const user = auth?.user ?? {};
    const role = user.role ?? '';
    const [moreOpen, setMoreOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [collapsed, setCollapsed] = useState(readCollapsed);

    const toggleSidebar = () => {
        setCollapsed((was) => {
            try { window.localStorage.setItem(SIDEBAR_KEY, was ? 'open' : 'closed'); } catch { /* private mode */ }
            return !was;
        });
    };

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
    const displayName = role === 'tutor' ? teacherName(user.name) : user.name;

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

    // Extra shortcuts in the account menu, per role.
    const accountLinks = [
        role === 'tutor' && { label: 'My public profile', href: route('tutor.profile.edit'), icon: 'person' },
        role === 'parent' && { label: 'My children', href: route('parent.children.index'), icon: 'child' },
        { label: 'Messages', href: route('messages.index'), icon: 'chat' },
        { label: 'Notifications', href: route('notifications.index'), icon: 'bell' },
        { label: 'Account settings', href: route('profile.edit'), icon: 'settings' },
    ].filter(Boolean);

    return (
        <div className="min-h-screen bg-white">
            {/* Sidebar (tablets and up). The button at the top folds it to icons only; the choice is remembered. */}
            <aside
                className={
                    'group/aside fixed inset-y-0 left-0 z-40 hidden flex-col border-r-[1.5px] border-black bg-gradient-to-b from-[#B3DFDF] via-[#B3DFDF] to-[#A9D9D3] transition-[width] duration-200 md:flex print:hidden ' +
                    (collapsed ? 'w-[84px]' : 'w-64')
                }
            >
                {/* Folded: the HKAT flower sits here, and turns into the open button
                    when the mouse is over the sidebar (or the button has keyboard focus). */}
                <div className={'flex h-[76px] shrink-0 items-center border-b border-[#006B6B]/15 ' + (collapsed ? 'justify-center px-2' : 'justify-between gap-2 pl-4 pr-3')}>
                    {collapsed ? (
                        <div className="relative h-11 w-11">
                            <span
                                className="pointer-events-none absolute inset-0 flex items-center justify-center transition duration-200 group-hover/aside:scale-75 group-hover/aside:opacity-0 group-focus-within/aside:scale-75 group-focus-within/aside:opacity-0"
                                aria-hidden="true"
                            >
                                <HkatLogo className="h-11 w-11 drop-shadow-[0_3px_6px_rgba(0,80,80,0.25)]" />
                            </span>
                            <button
                                type="button"
                                onClick={toggleSidebar}
                                aria-label="Open menu"
                                aria-expanded="false"
                                title="Open menu"
                                className="absolute inset-0 flex scale-90 items-center justify-center rounded-xl border border-white/80 bg-white text-[#006B6B] opacity-0 shadow-[0_6px_14px_-8px_rgba(0,80,80,0.8)] transition duration-200 hover:bg-[#FBF4DC] focus:outline-none focus-visible:scale-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#006B6B] group-hover/aside:scale-100 group-hover/aside:opacity-100"
                            >
                                <Icon name="sidebarOpen" className="h-5 w-5" />
                            </button>
                        </div>
                    ) : (
                        <>
                            <Link href="/" aria-label="HKAT home" className="min-w-0">
                                <BrandMark />
                            </Link>
                            <button
                                type="button"
                                onClick={toggleSidebar}
                                aria-label="Close menu"
                                aria-expanded="true"
                                title="Close menu"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/60 text-[#006B6B] transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B]"
                            >
                                <Icon name="sidebarClose" className="h-5 w-5" />
                            </button>
                        </>
                    )}
                </div>

                <nav className={'flex flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden pb-4 pt-5 ' + (collapsed ? 'items-center px-2' : 'px-3')} aria-label="Main menu">
                    {!collapsed && <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#006B6B]/70">Menu</p>}
                    {links.map((link) => (
                        <SideLink key={link.label} link={link} collapsed={collapsed} />
                    ))}
                </nav>

                <div className={'shrink-0 border-t border-[#006B6B]/15 py-4 ' + (collapsed ? 'flex justify-center px-2' : 'px-3')}>
                    <button
                        type="button"
                        onClick={logOut}
                        title="Log out"
                        aria-label="Log out"
                        className={'group flex items-center gap-3 rounded-2xl text-[15px] font-medium text-[#8a1c12] transition-colors hover:bg-white/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] ' + (collapsed ? 'p-1' : 'w-full px-2 py-1.5')}
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/55 text-[#B42318] transition group-hover:border-[#B42318]/30 group-hover:bg-[#FDECEA]">
                            <Icon name="logout" className="h-5 w-5" />
                        </span>
                        {!collapsed && 'Log out'}
                    </button>
                </div>
            </aside>

            <div className={'pb-20 md:pb-0 print:p-0 ' + (collapsed ? 'md:pl-[84px]' : 'md:pl-64')}>
                {/* On phones the icons get their own row above the title, so the title has the full width.
                    After scrolling, phones show only the icon row. */}
                <header
                    className={
                        'sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-white/95 px-4 backdrop-blur sm:flex-nowrap sm:gap-4 sm:px-8 print:hidden ' +
                        (scrolled ? 'border-b border-black/20 py-2 sm:h-[72px] sm:py-0' : 'border-b-[1.5px] border-transparent pb-2 pt-3 sm:pt-6')
                    }
                >
                    <div className={'order-2 w-full min-w-0 sm:order-1 sm:w-auto sm:flex-1 ' + (scrolled ? 'hidden sm:block [&_p]:hidden' : '')}>
                        {header ?? (
                            <h1 className="font-display text-2xl font-bold text-gray-900">
                                {greeting}{firstName ? `, ${firstName}` : ''}
                            </h1>
                        )}
                    </div>

                    <div className="order-1 flex w-full shrink-0 items-center gap-1 sm:order-2 sm:w-auto sm:gap-2">
                        <Link href="/" aria-label="HKAT home" className="mr-auto md:hidden">
                            <HkatLogo className="h-9 w-9" />
                        </Link>
                        <NotificationBell />
                        <Link href={route('messages.index')} aria-label="Messages" title="Messages" className="rounded-full p-2 text-gray-900 hover:bg-[#B3DFDF]">
                            <Icon name="mail" className="h-6 w-6" />
                        </Link>
                        <Link href={route('profile.edit')} aria-label="Account settings" title="Account settings" className="hidden rounded-full p-2 text-gray-900 hover:bg-[#B3DFDF] sm:inline-flex">
                            <Icon name="settings" className="h-6 w-6" />
                        </Link>

                        <Menu as="div" className="relative ml-1">
                            <MenuButton
                                className="flex items-center gap-2 rounded-2xl bg-white p-1 text-left hover:bg-[#F3F8F8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] sm:border-[1.5px] sm:border-black/60 sm:py-1.5 sm:pl-1.5 sm:pr-2.5"
                                aria-label={`Account menu for ${user.name ?? 'you'}`}
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8FB27A] text-sm font-bold text-white">
                                    {(user.name ?? '?').charAt(0).toUpperCase()}
                                </span>
                                <span className="hidden leading-tight sm:block">
                                    <span className="block max-w-[9rem] truncate text-sm text-gray-700">{displayName}</span>
                                    <span className="inline-block rounded-full bg-[#EAF1D1] px-2 text-xs capitalize text-gray-700">{role}</span>
                                </span>
                                <Icon name="chevronDown" className="hidden h-4 w-4 text-gray-600 sm:block" />
                            </MenuButton>

                            <MenuItems
                                anchor="bottom end"
                                className="z-50 mt-2 w-64 origin-top-right rounded-2xl border-[1.5px] border-black bg-white p-2 shadow-xl focus:outline-none [--anchor-gap:8px]"
                            >
                                <div className="mb-1 border-b border-black/10 px-3 pb-3 pt-2">
                                    <p className="truncate font-semibold text-gray-900">{displayName}</p>
                                    <p className="truncate text-sm text-gray-600">{user.email}</p>
                                    <span className="mt-1 inline-block rounded-full bg-[#EAF1D1] px-2 text-xs capitalize text-gray-700">{role}</span>
                                </div>
                                {accountLinks.map((item) => (
                                    <MenuItem key={item.label}>
                                        <Link href={item.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gray-900 data-[focus]:bg-[#EAF1D1]">
                                            <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                                            {item.label}
                                        </Link>
                                    </MenuItem>
                                ))}
                                <div className="my-1 border-t border-black/10" />
                                <MenuItem>
                                    <button type="button" onClick={logOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#B42318] data-[focus]:bg-red-50">
                                        <Icon name="logout" className="h-5 w-5 shrink-0" />
                                        Log out
                                    </button>
                                </MenuItem>
                            </MenuItems>
                        </Menu>
                    </div>
                </header>

                <FlashToast />
                <ConfirmHost />
                <DatabaseErrorBanner />
                <main className="min-w-0 overflow-x-clip">{children}</main>

                {/* Phone menu: 4 links and "More". It never scrolls sideways. */}
                {moreOpen && (
                    <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMoreOpen(false)}>
                        <div
                            role="dialog"
                            aria-label="More"
                            className="absolute inset-x-0 bottom-[64px] max-h-[70vh] overflow-y-auto rounded-t-3xl border-t-[1.5px] border-black bg-white p-3 shadow-xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {moreLinks.map((link) => (
                                <Link
                                    key={link.label}
                                    href={linkRoute(link)}
                                    onClick={() => setMoreOpen(false)}
                                    className={'flex items-center gap-4 rounded-2xl px-4 py-3 text-lg ' + (route().current(link.match) ? 'bg-[#EAF1D1] font-semibold' : 'hover:bg-gray-50')}
                                >
                                    <Icon name={link.icon} className="h-6 w-6 shrink-0" />
                                    {link.label}
                                </Link>
                            ))}
                            <Link
                                href={route('profile.edit')}
                                onClick={() => setMoreOpen(false)}
                                className={'flex items-center gap-4 rounded-2xl px-4 py-3 text-lg ' + (route().current('profile.edit') ? 'bg-[#EAF1D1] font-semibold' : 'hover:bg-gray-50')}
                            >
                                <Icon name="settings" className="h-6 w-6 shrink-0" />
                                Account settings
                            </Link>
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

                <nav className="fixed inset-x-0 bottom-0 z-50 flex h-16 border-t-[1.5px] border-black bg-[#B3DFDF] pb-[env(safe-area-inset-bottom)] md:hidden print:hidden" aria-label="Main menu">
                    {phoneLinks.map((link) => {
                        const active = route().current(link.match);
                        return (
                            <Link
                                key={link.label}
                                href={linkRoute(link)}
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
