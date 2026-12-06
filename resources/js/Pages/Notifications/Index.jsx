import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { fmtDateTime } from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

export default function Index({ notifications = [], pagination = null, unreadCount = 0 }) {
    const [markingAll, setMarkingAll] = useState(false);

    const markAll = () => {
        setMarkingAll(true);
        router.patch(route('notifications.read-all'), {}, { preserveScroll: true, onFinish: () => setMarkingAll(false) });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Notifications</h1>
                    <p className="text-gray-700">{unreadCount > 0 ? unreadCount + ' unread' : 'You’re all caught up'}</p>
                </div>
            }
        >
            <Head title="Notifications" />

            <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-gray-600">
                        {pagination && pagination.total > 0 ? 'Showing ' + pagination.from + '–' + pagination.to + ' of ' + pagination.total : ''}
                    </p>
                    <Button
                        size="sm"
                        variant="secondary"
                        icon="checkCircle"
                        onClick={markAll}
                        disabled={unreadCount === 0}
                        busy={markingAll}
                        busyLabel="Updating..."
                    >
                        Mark all as read
                    </Button>
                </div>

                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-black bg-white px-6 py-12 text-center text-gray-700">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF1D1] text-[#006B6B]">
                            <Icon name="bell" className="h-7 w-7" />
                        </span>
                        You have no notifications yet.
                    </div>
                ) : (
                    <ul className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
                        {notifications.map((notification) => (
                            <NotificationRow key={notification.id} notification={notification} />
                        ))}
                    </ul>
                )}

                {pagination && pagination.lastPage > 1 && (
                    <nav className="flex items-center justify-between gap-3" aria-label="Pages">
                        {pagination.prev ? (
                            <Button size="sm" variant="secondary" href={pagination.prev}>
                                <Icon name="arrowLeft" className="h-4 w-4" strokeWidth={2} /> Newer
                            </Button>
                        ) : <span />}
                        <span className="text-sm text-gray-600">Page {pagination.page} of {pagination.lastPage}</span>
                        {pagination.next ? (
                            <Button size="sm" variant="secondary" href={pagination.next}>
                                Older <Icon name="arrowRight" className="h-4 w-4" strokeWidth={2} />
                            </Button>
                        ) : <span />}
                    </nav>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

function NotificationRow({ notification }) {
    const [busy, setBusy] = useState(false);
    const data = notification.data || {};
    const unread = !notification.read_at;

    const markRead = () => {
        setBusy(true);
        router.patch(route('notifications.read', notification.id), {}, { preserveScroll: true, onFinish: () => setBusy(false) });
    };

    return (
        <li className={'flex items-start gap-3 border-b border-black/15 px-4 py-4 last:border-b-0 sm:gap-4 sm:px-5 ' + (unread ? 'bg-[#EAF1D1]' : 'bg-white')}>
            <span className={'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ' + (unread ? 'bg-[#006B6B] text-white' : 'bg-gray-100 text-gray-500')}>
                <Icon name="bell" className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h2 className={'text-base ' + (unread ? 'font-bold text-gray-900' : 'font-semibold text-gray-800')}>
                        {data.title || 'Notification'}
                        {unread && <span className="sr-only"> (unread)</span>}
                    </h2>
                    <time dateTime={notification.created_at} title={fmtDateTime(notification.created_at)} className="text-xs text-gray-600">
                        {notification.ago || fmtDateTime(notification.created_at)}
                    </time>
                </div>
                {data.message && <p className="mt-0.5 text-sm text-gray-700">{data.message}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    {data.url && (
                        <Button size="sm" variant="soft" icon="arrowRight" href={route('notifications.open', notification.id)}>Open</Button>
                    )}
                    {unread && (
                        <Button size="sm" variant="ghost" icon="check" onClick={markRead} busy={busy} busyLabel="Marking...">Mark as read</Button>
                    )}
                </div>
            </div>
        </li>
    );
}
