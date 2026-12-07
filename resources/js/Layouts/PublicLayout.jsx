import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import BrandMark from '@/Components/BrandMark';
import HkatLogo from '@/Components/HkatLogo';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import TermsModal from '@/Components/TermsModal';

// Header, footer and help pop-ups for the public pages (landing, terms).

export const NAV_LINKS = [
    { label: 'Services', href: '/#services' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'About Us', href: '/#about' },
    { label: 'Why Choose Us', href: '/#why-us' },
];

const FAQS = [
    { q: 'How do I book a session?', a: 'Sign up for a free parent account, add your child, then choose "Book a session". Pick the subject, date and time, and we match a tutor who is free then.' },
    { q: 'Do you offer online and face-to-face lessons?', a: 'Yes. You choose online or face-to-face when you book. Online sessions have a Join button on your dashboard.' },
    { q: 'When do I pay?', a: 'You can book first and pay afterward from Billing. A session is only reserved for your child once it is paid.' },
    { q: 'Can I cancel a booking?', a: 'You can cancel a booking yourself while it is still unpaid. Paid sessions are non-refundable, but if the studio cancels a paid session your payment is refunded.' },
    { q: 'How do I reschedule a paid session?', a: 'Message your tutor or the studio at least 24 hours before the session starts. A new slot depends on availability.' },
    { q: "How do I see my child's progress?", a: 'After each session the tutor adds notes and photos. You can see them under Progress in your parent account.' },
    { q: 'How do I become a tutor?', a: 'Tutor accounts are created by the studio, not through sign-up. Reach out to the studio if you would like to teach with us.' },
];

export function PillButton({ children, href = '#', variant = 'solid', className = '' }) {
    const base = 'inline-flex items-center justify-center gap-2 rounded-full border border-black/80 px-5 py-2.5 font-semibold transition-colors';
    const styles = {
        solid: 'bg-[#DCE7C3] text-[#25311f] hover:bg-[#cfe0ac]',
        outline: 'bg-white text-[#25311f] hover:bg-[#f5f5f5]',
        white: 'bg-white text-[#25311f] hover:bg-[#f5f5f5]',
    };
    return (
        <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
            {children}
        </Link>
    );
}

export default function PublicLayout({ children }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const [menuOpen, setMenuOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [policy, setPolicy] = useState(null); // 'terms' | 'privacy' | null
    const onHome = usePage().component === 'Landing';
    const [activeSection, setActiveSection] = useState('top');

    // Underline the nav link of the section on screen (landing page only).
    useEffect(() => {
        if (!onHome || typeof IntersectionObserver === 'undefined') return undefined;
        const ids = ['top', ...NAV_LINKS.map((link) => link.href.split('#')[1])];
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
                if (visible) setActiveSection(visible.target.id);
            },
            { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.25, 0.5] },
        );
        ids.map((id) => document.getElementById(id)).filter(Boolean).forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [onHome]);

    // Close the phone menu with Escape, and when the screen grows to desktop size.
    useEffect(() => {
        if (!menuOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
        const onResize = () => window.innerWidth >= 1024 && setMenuOpen(false);
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', onResize);
        };
    }, [menuOpen]);

    return (
        <>
            <div className="font-body bg-white text-[#232323]">
                <header className="sticky top-0 z-50 border-b border-black/10 bg-[#A9D9D3]/95 backdrop-blur">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                        <Link href="/" className="min-w-0" aria-label="Happy Kid Arts and Tutorials home">
                            <BrandMark />
                        </Link>

                        <nav className="hidden items-center gap-1 text-[15px] font-medium text-[#1c1c1c] lg:flex" aria-label="Page sections">
                            {[{ label: 'Home', href: '/#top', id: 'top' }, ...NAV_LINKS].map((link) => {
                                const id = link.id ?? link.href.split('#')[1];
                                const active = onHome && activeSection === id;
                                return (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        aria-current={active ? 'true' : undefined}
                                        className={
                                            'relative rounded-full px-3 py-2 transition-colors hover:bg-white/40 ' +
                                            (active ? 'font-semibold text-[#006B6B]' : '')
                                        }
                                    >
                                        {link.label}
                                        {active && <span className="absolute inset-x-3 -bottom-0.5 h-[3px] rounded-full bg-[#006B6B]" aria-hidden="true" />}
                                    </a>
                                );
                            })}
                        </nav>

                        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                            {user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="hidden items-center gap-2 rounded-full bg-[#006B6B] px-5 py-2.5 font-semibold text-white shadow-[0_8px_20px_-10px_rgba(0,107,107,0.9)] transition hover:bg-[#005555] sm:inline-flex"
                                >
                                    <Icon name="grid" className="h-4 w-4" /> My dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('register')}
                                        className="hidden items-center gap-2 rounded-full bg-[#006B6B] px-5 py-2.5 font-semibold text-white shadow-[0_8px_20px_-10px_rgba(0,107,107,0.9)] transition hover:bg-[#005555] sm:inline-flex"
                                    >
                                        Book a session <Icon name="arrowRight" className="h-4 w-4" />
                                    </Link>
                                    <PillButton href={route('login')} variant="outline" className="hidden sm:inline-flex">Log in</PillButton>
                                </>
                            )}
                            <button
                                type="button"
                                onClick={() => setMenuOpen((open) => !open)}
                                aria-expanded={menuOpen}
                                aria-controls="public-menu"
                                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/70 bg-white/70 text-[#1c1c1c] hover:bg-white lg:hidden"
                            >
                                <Icon name={menuOpen ? 'close' : 'menu'} className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {menuOpen && (
                        <div id="public-menu" className="border-t border-black/10 bg-[#A9D9D3] px-4 pb-5 pt-2 shadow-md sm:px-6 lg:hidden">
                            <nav className="flex flex-col" aria-label="Page sections">
                                {NAV_LINKS.map((link) => (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        onClick={() => setMenuOpen(false)}
                                        className="flex items-center justify-between rounded-xl px-3 py-3 text-base font-medium text-[#1c1c1c] hover:bg-white/50"
                                    >
                                        {link.label}
                                        <Icon name="chevronRight" className="h-4 w-4 opacity-60" />
                                    </a>
                                ))}
                            </nav>
                            <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
                                {user ? (
                                    <PillButton href={route('dashboard')} className="col-span-2">My dashboard</PillButton>
                                ) : (
                                    <>
                                        <PillButton href={route('login')} variant="outline">Log in</PillButton>
                                        <Link href={route('register')} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#006B6B] px-5 py-2.5 font-semibold text-white hover:bg-[#005555]">
                                            Sign up
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </header>

                <main>{children}</main>

                <footer className="bg-[#E4EDCE] pt-12 md:pt-16">
                    <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
                        <div className="sm:col-span-2 md:col-span-1">
                            <div className="flex items-center gap-2">
                                <HkatLogo className="h-8 w-8" />
                                <span className="font-display font-semibold">Happy Kid Arts and Tutorials</span>
                            </div>
                            <p className="mt-4 max-w-xs text-sm text-[#444]">
                                Nurturing young artists and learners since day one. From step-by-step art coaching to
                                school tutoring and party painting events, we make learning fun.
                            </p>
                        </div>

                        <div>
                            <h2 className="font-display mb-4 font-semibold">Quick Links</h2>
                            <ul className="space-y-1 text-sm text-[#333]">
                                <li><Link href="/tutors" className="inline-flex min-h-[36px] items-center hover:underline">Find a Tutor</Link></li>
                                {NAV_LINKS.map((link) => (
                                    <li key={link.label}>
                                        <a href={link.href} className="inline-flex min-h-[36px] items-center hover:underline">{link.label}</a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <h2 className="font-display mb-4 font-semibold">Support</h2>
                            <ul className="space-y-1 text-sm text-[#333]">
                                <li><FooterButton icon="help" onClick={() => setHelpOpen(true)}>Help Center &amp; FAQs</FooterButton></li>
                                <li><FooterButton icon="flag" onClick={() => setReportOpen(true)}>Report a Problem</FooterButton></li>
                                <li><FooterButton icon="shield" onClick={() => setPolicy('privacy')}>Privacy Policy</FooterButton></li>
                                <li><FooterButton icon="clipboard" onClick={() => setPolicy('terms')}>Terms of Service</FooterButton></li>
                            </ul>
                        </div>
                    </div>

                    <div className="mt-12 bg-[#A9D9D9] px-4 py-4">
                        <p className="text-center text-sm text-[#1c1c1c]">
                            &copy; {new Date().getFullYear()} Happy Kid Arts and Tutorials &mdash; All rights reserved.
                        </p>
                    </div>
                </footer>
            </div>

            <HelpModal show={helpOpen} onClose={() => setHelpOpen(false)} onReport={() => { setHelpOpen(false); setReportOpen(true); }} />
            <ReportModal show={reportOpen} onClose={() => setReportOpen(false)} signedIn={Boolean(user)} />
            <TermsModal
                show={policy !== null}
                tab={policy ?? 'terms'}
                onTab={setPolicy}
                onClose={() => setPolicy(null)}
                title="Terms and Privacy"
            />
        </>
    );
}

function FooterButton({ icon, onClick, children }) {
    return (
        <button type="button" onClick={onClick} className="inline-flex min-h-[36px] items-center gap-2 text-left hover:underline">
            <Icon name={icon} className="h-4 w-4 shrink-0 opacity-70" />
            {children}
        </button>
    );
}

function ModalHeader({ title, icon, onClose }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-black/25 bg-[#B3DFDF] px-5 py-4 sm:px-6">
            <h2 className="font-display flex items-center gap-2 text-xl font-bold sm:text-2xl">
                <Icon name={icon} className="h-6 w-6" />
                {title}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-white/60">
                <Icon name="close" className="h-5 w-5" />
            </button>
        </div>
    );
}

function HelpModal({ show, onClose, onReport }) {
    const [open, setOpen] = useState(0);

    return (
        <Modal show={show} onClose={onClose} maxWidth="2xl">
            <ModalHeader title="Help Center & FAQs" icon="help" onClose={onClose} />
            <div className="max-h-[60vh] overflow-y-auto px-5 py-4 sm:px-6">
                <ul className="divide-y divide-black/10">
                    {FAQS.map((faq, i) => (
                        <li key={faq.q}>
                            <button
                                type="button"
                                onClick={() => setOpen(open === i ? -1 : i)}
                                aria-expanded={open === i}
                                className="flex w-full items-center justify-between gap-4 py-3 text-left font-semibold"
                            >
                                {faq.q}
                                <Icon name="chevronDown" className={'h-5 w-5 shrink-0 transition-transform ' + (open === i ? 'rotate-180' : '')} />
                            </button>
                            {open === i && <p className="pb-4 text-sm leading-relaxed text-gray-700">{faq.a}</p>}
                        </li>
                    ))}
                </ul>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/20 px-5 py-4 sm:px-6">
                <p className="text-sm text-gray-600">Still stuck?</p>
                <div className="flex gap-3">
                    <button type="button" onClick={onReport} className="rounded-full border border-black px-5 py-2 text-sm hover:bg-gray-50">Report a problem</button>
                    <button type="button" onClick={onClose} className="rounded-full bg-[#006B6B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#005555]">Done</button>
                </div>
            </div>
        </Modal>
    );
}

function ReportModal({ show, onClose, signedIn }) {
    return (
        <Modal show={show} onClose={onClose} maxWidth="lg">
            <ModalHeader title="Report a Problem" icon="flag" onClose={onClose} />
            <div className="space-y-4 px-5 py-5 text-sm leading-relaxed text-gray-800 sm:px-6">
                <div className="flex gap-3 rounded-2xl bg-[#EAF1D1] p-4">
                    <Icon name="chat" className="h-5 w-5 shrink-0" />
                    <p>
                        <span className="font-semibold">About a session?</span> Open the session in your account and
                        message your tutor directly.
                    </p>
                </div>
                <div className="flex gap-3 rounded-2xl bg-[#EAF1D1] p-4">
                    <Icon name="card" className="h-5 w-5 shrink-0" />
                    <p>
                        <span className="font-semibold">Account, payment or something not working?</span> Contact the
                        Happy Kid Arts and Tutorials studio and tell us what you were doing and what went wrong.
                    </p>
                </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-black/20 px-5 py-4 sm:px-6">
                <button type="button" onClick={onClose} className="rounded-full border border-black px-5 py-2 text-sm hover:bg-gray-50">Close</button>
                <Link
                    href={signedIn ? route('messages.index') : route('login')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#006B6B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#005555]"
                >
                    <Icon name={signedIn ? 'chat' : 'login'} className="h-4 w-4" />
                    {signedIn ? 'Open messages' : 'Log in to message'}
                </Link>
            </div>
        </Modal>
    );
}
