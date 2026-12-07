import Icon from '@/Components/Icon';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function NotificationBell() {
    const { auth } = usePage().props;
    const data = auth?.notifications || { unreadCount: 0, items: [] };
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('all');

    // Esc closes the panel, and the page behind doesn't scroll while it's open.
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, [open]);

    const items = tab === 'unread' ? data.items.filter((item) => !item.readAt) : data.items;

    const markAll = () => {
        router.patch(route('notifications.read-all'), {}, { preserveScroll: true, preserveState: true });
    };

    // The server marks it as read and sends you to the exact item it's about.
    const openItem = (item) => {
        setOpen(false);
        router.visit(route('notifications.open', item.id));
    };

    // The panel is drawn at the end of <body>: the top bar has a blur effect,
    // and inside it a full-screen panel would be squeezed to the bar's size.
    const panel = (
        <div className="fixed inset-0 z-[60] flex justify-end bg-[#0f2a2a]/45 backdrop-blur-[2px]" onClick={() => setOpen(false)}>
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Notifications"
                className="hkat-drawer flex h-full w-full max-w-md flex-col bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-20px_0_50px_-20px_rgba(0,0,0,0.35)] sm:rounded-l-3xl sm:border-l-[1.5px] sm:border-black"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1D1] text-[#006B6B]">
                            <Icon name="bell" className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-display text-2xl font-bold leading-tight">Notifications</h2>
                            <p className="text-sm text-gray-600">
                                {data.unreadCount > 0 ? data.unreadCount + ' unread' : 'You’re all caught up'}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-gray-100">
                        <Icon name="close" className="h-6 w-6" />
                    </button>
                </div>

                <div className="mt-4 px-5 sm:px-6">
                    <div className="inline-flex rounded-full border border-black/10 bg-[#FBFCF7] p-1" role="tablist" aria-label="Show">
                        {[{ key: 'all', label: 'All' }, { key: 'unread', label: 'Unread' + (data.unreadCount ? ' (' + data.unreadCount + ')' : '') }].map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                role="tab"
                                aria-selected={tab === option.key}
                                onClick={() => setTab(option.key)}
                                className={'min-h-[34px] rounded-full px-4 text-sm transition ' + (tab === option.key ? 'bg-[#006B6B] font-semibold text-white shadow-sm' : 'text-gray-700 hover:bg-white')}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mt-4 flex-1 overflow-y-auto border-t border-black/10">
                    {items.length === 0 && (
                        <div className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF1D1] text-[#006B6B]">
                                <Icon name="checkCircle" className="h-7 w-7" />
                            </span>
                            <p className="mt-3 font-semibold">{tab === 'unread' ? 'No unread notifications' : 'No notifications yet'}</p>
                            <p className="text-sm text-gray-600">New bookings, payments and messages will show up here.</p>
                        </div>
                    )}
                    {items.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => openItem(item)}
                            className={'group flex w-full items-start gap-3 border-b border-black/5 px-5 py-4 text-left transition hover:bg-[#F4F8EC] sm:px-6 ' + (item.readAt ? 'bg-white' : 'bg-[#EAF1D1]/60')}
                        >
                            <span className={'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ' + (item.readAt ? 'bg-gray-100 text-gray-500' : 'bg-[#006B6B] text-white')}>
                                <Icon name="bell" className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-3">
                                    <span className={'text-[15px] leading-snug ' + (item.readAt ? 'text-gray-800' : 'font-semibold text-[#1c1c1c]')}>{item.title}</span>
                                    <span className="shrink-0 text-xs text-gray-500">{item.createdAt}</span>
                                </span>
                                <span className="mt-0.5 block text-sm leading-relaxed text-gray-700">{item.message}</span>
                            </span>
                            {!item.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#006B6B]" aria-label="Unread" />}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 bg-white px-5 py-4 sm:rounded-bl-3xl sm:px-6">
                    <button
                        type="button"
                        onClick={markAll}
                        disabled={data.unreadCount === 0}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/15 bg-[#EAF1D1] px-4 text-sm font-semibold text-[#1c1c1c] transition hover:bg-[#dfe9c2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Icon name="check" className="h-4 w-4" strokeWidth={2.2} /> Mark all as read
                    </button>
                    <Link href={route('notifications.index')} onClick={() => setOpen(false)} className="inline-flex min-h-[38px] items-center gap-1 text-sm font-semibold text-[#006B6B] hover:underline">
                        View all <Icon name="arrowRight" className="h-4 w-4" />
                    </Link>
                </div>
            </aside>
        </div>
    );

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} aria-label={data.unreadCount > 0 ? 'Notifications, ' + data.unreadCount + ' unread' : 'Notifications'} title="Notifications" className="relative rounded-full p-2 text-gray-900 hover:bg-[#B3DFDF]">
                <Icon name="bell" className="h-6 w-6" />
                {data.unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-[#006B6B] px-1 text-xs text-white">
                        {data.unreadCount > 9 ? '9+' : data.unreadCount}
                    </span>
                )}
            </button>

            {open && createPortal(panel, document.body)}
        </>
    );
}
