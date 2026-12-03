import ConversationList, { displayName, initials } from '@/Components/ConversationList';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' · ';
const MAX = 2000;
const GROUP_GAP_MS = 5 * 60 * 1000; // messages within 5 minutes from the same person are grouped

function time(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function dayLabel(value) {
    const date = new Date(value);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === now.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

function sessionLine(session) {
    if (!session) return 'Tutoring session';
    const parts = [session.subject];
    if (session.student) parts.push(session.student);
    if (session.date) {
        const [y, m, d] = session.date.split('-').map(Number);
        parts.push(new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    }
    if (session.start) {
        const [h, min] = session.start.split(':').map(Number);
        parts.push((h % 12 === 0 ? 12 : h % 12) + ':' + String(min).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'));
    }
    return parts.filter(Boolean).join(DOT);
}

// Day separators, then runs of messages from the same person close in time.
function buildRows(messages) {
    const rows = [];
    let lastDay = null;
    messages.forEach((m, i) => {
        const day = new Date(m.created_at).toDateString();
        if (day !== lastDay) {
            rows.push({ type: 'day', key: 'd' + m.id, label: dayLabel(m.created_at) });
            lastDay = day;
        }
        const next = messages[i + 1];
        const endsGroup = !next
            || next.mine !== m.mine
            || new Date(next.created_at).toDateString() !== day
            || new Date(next.created_at) - new Date(m.created_at) > GROUP_GAP_MS;
        rows.push({ type: 'msg', key: m.id, message: m, endsGroup });
    });
    return rows;
}

function Composer({ conversationId }) {
    const { data, setData, post, processing, reset, errors } = useForm({ body: '' });
    const box = useRef(null);

    // The box grows with the text, up to about 6 lines.
    useEffect(() => {
        if (!box.current) return;
        box.current.style.height = 'auto';
        box.current.style.height = Math.min(box.current.scrollHeight, 160) + 'px';
    }, [data.body]);

    const send = () => {
        if (!data.body.trim() || processing) return;
        post(route('messages.send', conversationId), {
            preserveScroll: true,
            onSuccess: () => { reset('body'); box.current?.focus(); },
        });
    };

    const left = MAX - data.body.length;

    return (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-black/20 p-3">
            <div className="flex items-end gap-3">
                <label className="min-w-0 flex-1">
                    <span className="sr-only">Message</span>
                    <textarea
                        ref={box}
                        rows={1}
                        maxLength={MAX}
                        value={data.body}
                        onChange={(e) => setData('body', e.target.value)}
                        onKeyDown={(e) => {
                            // Enter sends; Shift + Enter makes a new line.
                            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                send();
                            }
                        }}
                        placeholder="Type a message"
                        className="block max-h-40 w-full resize-none rounded-3xl border border-black/40 bg-white px-4 py-2.5 focus:border-[#006B6B] focus:ring-[#006B6B]"
                    />
                </label>
                <button
                    type="submit"
                    disabled={processing || !data.body.trim()}
                    className="rounded-full bg-[#006B6B] px-5 py-2.5 font-semibold text-white hover:bg-[#005555] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {processing ? 'Sending...' : 'Send'}
                </button>
            </div>
            <div className="mt-1 flex justify-between px-2 text-xs text-gray-600">
                <span>Enter to send, Shift + Enter for a new line</span>
                {left <= 200 && <span className={left <= 20 ? 'font-semibold text-red-700' : ''}>{left} characters left</span>}
            </div>
            {errors.body && <p className="px-2 text-sm text-red-700">{errors.body}</p>}
        </form>
    );
}

export default function Show({ conversation, conversations = [], archivedCount = 0 }) {
    const scroller = useRef(null);
    const messages = conversation.messages || [];
    const name = displayName(conversation.person, conversation.personRole);
    const lastMine = [...messages].reverse().find((m) => m.mine);
    const lastId = messages.length ? messages[messages.length - 1].id : 0;

    // Checks for new messages every few seconds; this also marks theirs as read.
    usePoll(4000, { only: ['conversation', 'conversations', 'archivedCount'] });

    // Stay at the bottom when a new message arrives.
    useEffect(() => {
        if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
    }, [lastId]);

    const toggleArchive = () => router.patch(route('messages.archive', conversation.id), { archived: !conversation.archived });

    return (
        <AuthenticatedLayout header={<h1 className="text-2xl font-bold text-gray-900" style={FONT_HEAD}>Messages</h1>}>
            <Head title={'Messages with ' + name} />

            <div className="px-6 pb-12 pt-6 sm:px-8">
                <div className="grid h-[75vh] min-h-[30rem] overflow-hidden rounded-3xl border-[1.5px] border-black bg-white md:grid-cols-[22rem_1fr]">
                    <div className="hidden min-h-0 border-r border-black/20 md:block">
                        <ConversationList conversations={conversations} activeId={conversation.id} archivedCount={archivedCount} />
                    </div>

                    <div className="flex min-h-0 flex-col">
                        <div className="flex items-center gap-3 border-b border-black/20 px-4 py-3">
                            <Link href={route('messages.index')} className="rounded-full px-2 text-2xl leading-none hover:bg-gray-100 md:hidden" aria-label="All messages">&lsaquo;</Link>
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#006B6B] text-sm font-bold text-white">{initials(conversation.person)}</span>
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-xl font-semibold" style={FONT_HEAD}>{name}</div>
                                <div className="truncate text-sm text-gray-700">{sessionLine(conversation.session)}</div>
                            </div>
                            <button type="button" onClick={toggleArchive} className="shrink-0 rounded-full border border-black bg-white px-3 py-1.5 text-sm hover:bg-gray-50">
                                {conversation.archived ? 'Unarchive' : 'Archive'}
                            </button>
                        </div>

                        {conversation.archived && (
                            <p className="border-b border-black/10 bg-[#FFF8DC] px-4 py-2 text-sm">This chat is archived. It comes back to your list if a new message arrives.</p>
                        )}

                        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto bg-[#EEF7F7] px-4 py-4" aria-live="polite">
                            {messages.length === 0 && <p className="mt-10 text-center text-gray-700">No messages yet. Say hello to {name}!</p>}
                            {buildRows(messages).map((row) => {
                                if (row.type === 'day') {
                                    return (
                                        <div key={row.key} className="my-4 flex items-center gap-3 text-xs font-semibold text-gray-600">
                                            <span className="h-px flex-1 bg-black/10" />{row.label}<span className="h-px flex-1 bg-black/10" />
                                        </div>
                                    );
                                }
                                const m = row.message;
                                return (
                                    <div key={row.key} className={'flex flex-col ' + (m.mine ? 'items-end' : 'items-start') + (row.endsGroup ? ' mb-3' : ' mb-1')}>
                                        <div
                                            className={
                                                'max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 sm:max-w-[65%] ' +
                                                (m.mine ? 'bg-[#006B6B] text-white' : 'border border-black/15 bg-white text-gray-900') +
                                                (row.endsGroup ? (m.mine ? ' rounded-br-md' : ' rounded-bl-md') : '')
                                            }
                                        >
                                            {m.body}
                                        </div>
                                        {row.endsGroup && (
                                            <span className="mt-1 px-1 text-xs text-gray-600">
                                                {time(m.created_at)}
                                                {lastMine && m.id === lastMine.id && (m.read_at ? DOT + 'Seen ' + time(m.read_at) : DOT + 'Sent')}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <Composer conversationId={conversation.id} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
