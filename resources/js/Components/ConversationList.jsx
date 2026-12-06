import { teacherName } from '@/utils/teacherName';
import Icon from '@/Components/Icon';
import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { initials } from '@/utils/format';

export function displayName(name, role) {
    if (!name) return 'Conversation';
    return role === 'tutor' ? teacherName(name) : name;
}

export { initials };

// Where each role starts a new chat, for the empty list.
const START_HINT = {
    parent: 'No conversations yet. Use Message tutor on a session from your dashboard.',
    tutor: 'No conversations yet. Use Message parent on a student in My Students.',
};

function listTime(value) {
    if (!value) return '';
    const date = new Date(value);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// What the list shows under each chat: the last message, a photo, or an unsent note.
function previewText(c) {
    const last = c.last;
    if (!last) return 'No messages yet';
    if (last.unsent) return last.mine ? 'You unsent a message' : 'A message was unsent';
    const text = last.body || (last.photo ? 'Sent a photo' : '');
    return (last.mine ? 'You: ' : '') + (last.photo && last.body ? 'Photo · ' : '') + text;
}

// The list of chats: search, unread counts, last message, and the Archived view.
export default function ConversationList({ conversations = [], activeId = null, archivedView = false, archivedCount = 0 }) {
    const [query, setQuery] = useState('');
    const role = usePage().props.auth?.user?.role;
    const needle = query.trim().toLowerCase();
    const rows = conversations.filter((c) => (displayName(c.person, c.personRole) + ' ' + (c.subject || '')).toLowerCase().includes(needle));

    return (
        <div className="flex min-h-0 flex-col">
            <div className="space-y-3 border-b border-black/20 p-4">
                <label className="block">
                    <span className="sr-only">Search conversations</span>
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search conversations"
                        className="w-full rounded-full border border-black/40 bg-white px-4 py-2 text-sm focus:border-[#006B6B] focus:ring-[#006B6B]"
                    />
                </label>
                <div className="flex gap-2 text-sm">
                    <Link
                        href={route('messages.index')}
                        className={'inline-flex min-h-[32px] items-center rounded-full border px-3 py-1 ' + (!archivedView ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-gray-50')}
                    >
                        Chats
                    </Link>
                    <Link
                        href={route('messages.index', { archived: 1 })}
                        className={'inline-flex min-h-[32px] items-center rounded-full border px-3 py-1 ' + (archivedView ? 'border-[#006B6B] bg-[#006B6B] text-white' : 'border-black bg-white hover:bg-gray-50')}
                    >
                        Archived{archivedCount > 0 ? ' (' + archivedCount + ')' : ''}
                    </Link>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
                {rows.length === 0 && (
                    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-gray-700">
                        <Icon name={conversations.length > 0 ? 'search' : 'chat'} className="h-8 w-8 text-[#8FB27A]" />
                        {conversations.length > 0
                            ? 'No conversations match your search.'
                            : archivedView
                                ? 'No archived chats.'
                                : START_HINT[role] || 'No conversations yet.'}
                    </div>
                )}
                {rows.map((c) => {
                    const name = displayName(c.person, c.personRole);
                    const unread = c.unread > 0;
                    const active = c.id === activeId;
                    return (
                        <Link
                            key={c.id}
                            href={route('messages.show', c.id)}
                            className={'flex items-center gap-3 border-b border-black/10 px-4 py-3 ' + (active ? 'bg-[#EAF1D1]' : 'hover:bg-gray-50')}
                        >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#006B6B] text-sm font-bold text-white">
                                {initials(c.person)}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-2">
                                    <span className={'truncate ' + (unread ? 'font-bold' : 'font-semibold')}>{name}</span>
                                    <span className={'shrink-0 text-xs ' + (unread ? 'font-semibold text-[#006B6B]' : 'text-gray-600')}>{listTime(c.last?.created_at)}</span>
                                </span>
                                <span className="block truncate text-xs text-gray-600">{c.subject || 'Tutoring session'}</span>
                                <span className="flex items-center gap-2">
                                    <span className={'min-w-0 flex-1 truncate text-sm ' + (unread ? 'font-semibold text-gray-900' : 'text-gray-700')}>
                                        {previewText(c)}
                                    </span>
                                    {unread && (
                                        <span className="shrink-0 rounded-full bg-[#006B6B] px-2 py-0.5 text-xs font-bold text-white" aria-label={c.unread + ' unread'}>
                                            {c.unread}
                                        </span>
                                    )}
                                </span>
                            </span>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
