import ConversationList, { displayName, initials } from '@/Components/ConversationList';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const DOT = ' · ';
const MAX = 2000;
const GROUP_GAP_MS = 5 * 60 * 1000; // messages within 5 minutes from the same person are grouped

// Phone photos are often several MB. Shrink them in the browser first
// (longest side 1600 px, JPEG) so they fit PHP's upload limit.
async function shrink(file) {
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
        if (!blob) return file;
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
    } catch (error) {
        return file;
    }
}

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
    const { data, setData, post, processing, reset, errors, clearErrors } = useForm({ body: '', photo: null });
    const [preview, setPreview] = useState(null);
    const box = useRef(null);
    const picker = useRef(null);

    // The box grows with the text, up to about 6 lines.
    useEffect(() => {
        if (!box.current) return;
        box.current.style.height = 'auto';
        box.current.style.height = Math.min(box.current.scrollHeight, 160) + 'px';
    }, [data.body]);

    useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

    const pickPhoto = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        clearErrors('photo');
        const small = await shrink(file);
        setData('photo', small);
        setPreview(URL.createObjectURL(small));
    };

    const removePhoto = () => {
        setData('photo', null);
        setPreview(null);
    };

    const canSend = (data.body.trim() || data.photo) && !processing;

    const send = () => {
        if (!canSend) return;
        post(route('messages.send', conversationId), {
            preserveScroll: true,
            forceFormData: Boolean(data.photo),
            onSuccess: () => { reset('body', 'photo'); setPreview(null); box.current?.focus(); },
        });
    };

    const left = MAX - data.body.length;

    return (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-black/20 p-3">
            {preview && (
                <div className="mb-2 flex items-start gap-2 px-1">
                    <div className="relative">
                        <img src={preview} alt="Photo to send" className="h-20 w-20 rounded-xl border border-black/20 object-cover" />
                        <button
                            type="button"
                            onClick={removePhoto}
                            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-black bg-white text-sm leading-none hover:bg-gray-100"
                            aria-label="Remove photo"
                        >
                            &times;
                        </button>
                    </div>
                    <span className="pt-1 text-xs text-gray-600">Add a caption if you like, then press Send.</span>
                </div>
            )}
            <div className="flex items-end gap-2">
                <input ref={picker} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
                <button
                    type="button"
                    onClick={() => picker.current?.click()}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/40 bg-white text-[#006B6B] hover:bg-[#EAF1D1]"
                    aria-label="Add a photo"
                    title="Add a photo"
                >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="14" rx="2" />
                        <circle cx="9" cy="10" r="1.5" />
                        <path d="M21 16l-5-5-8 8" />
                    </svg>
                </button>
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
                        placeholder={data.photo ? 'Add a caption (optional)' : 'Type a message'}
                        className="block max-h-40 w-full resize-none rounded-3xl border border-black/40 bg-white px-4 py-2.5 focus:border-[#006B6B] focus:ring-[#006B6B]"
                    />
                </label>
                <button
                    type="submit"
                    disabled={!canSend}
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
            {errors.photo && <p className="px-2 text-sm text-red-700">{errors.photo}</p>}
        </form>
    );
}

// Full-size photo with a download link. Closes on Esc or a click outside.
function PhotoViewer({ src, onClose }) {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Photo">
            <img src={src} alt="Chat photo" className="max-h-[80vh] max-w-full rounded-xl" onClick={(e) => e.stopPropagation()} />
            <div className="mt-4 flex gap-3" onClick={(e) => e.stopPropagation()}>
                <a href={src + '?download=1'} className="rounded-full bg-white px-5 py-2 font-semibold text-[#006B6B] hover:bg-[#EAF1D1]">Download</a>
                <button type="button" onClick={onClose} className="rounded-full border border-white px-5 py-2 font-semibold text-white hover:bg-white/10">Close</button>
            </div>
        </div>
    );
}

function Bubble({ m, endsGroup, name, conversationId, onOpenPhoto, onPhotoLoad }) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    if (m.unsent) {
        return (
            <div className="max-w-[75%] rounded-2xl border border-dashed border-black/30 px-4 py-2 text-sm italic text-gray-600 sm:max-w-[65%]">
                {m.mine ? 'You unsent a message' : name + ' unsent a message'}
            </div>
        );
    }

    const unsend = () => {
        setBusy(true);
        router.patch(route('messages.unsend', [conversationId, m.id]), {}, {
            preserveScroll: true,
            onFinish: () => { setBusy(false); setConfirming(false); },
        });
    };

    const corner = endsGroup ? (m.mine ? ' rounded-br-md' : ' rounded-bl-md') : '';

    return (
        <div className={'group flex max-w-[75%] items-center gap-2 sm:max-w-[65%] ' + (m.mine ? 'flex-row-reverse' : '')}>
            <div
                className={
                    'min-w-0 overflow-hidden whitespace-pre-wrap break-words rounded-2xl ' +
                    (m.mine ? 'bg-[#006B6B] text-white' : 'border border-black/15 bg-white text-gray-900') +
                    corner
                }
            >
                {m.photo && (
                    <button type="button" onClick={() => onOpenPhoto(m.photo)} className="block" aria-label="Open photo">
                        <img src={m.photo} alt="Photo" onLoad={onPhotoLoad} className="max-h-64 w-full max-w-xs object-cover" />
                    </button>
                )}
                {m.body && <div className="px-4 py-2">{m.body}</div>}
            </div>
            {m.mine && (
                confirming ? (
                    <span className="flex shrink-0 items-center gap-1 text-xs">
                        <span className="text-gray-700">Unsend?</span>
                        <button type="button" disabled={busy} onClick={unsend} className="rounded-full bg-red-700 px-2 py-1 font-semibold text-white hover:bg-red-800 disabled:opacity-50">Yes</button>
                        <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-black/30 bg-white px-2 py-1 hover:bg-gray-50">No</button>
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => setConfirming(true)}
                        className="shrink-0 rounded-full px-3 py-2 text-xs text-gray-600 hover:bg-white hover:text-red-700 focus:opacity-100 sm:px-2 sm:py-1 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                        Unsend
                    </button>
                )
            )}
        </div>
    );
}

export default function Show({ conversation, conversations = [], archivedCount = 0 }) {
    const scroller = useRef(null);
    const [viewing, setViewing] = useState(null);
    const messages = conversation.messages || [];
    const name = displayName(conversation.person, conversation.personRole);
    const lastMine = [...messages].reverse().find((m) => m.mine);
    const lastId = messages.length ? messages[messages.length - 1].id : 0;

    // Checks for new messages every few seconds; this also marks theirs as read.
    usePoll(4000, { only: ['conversation', 'conversations', 'archivedCount'] });

    // Stay at the bottom when a new message arrives.
    const atBottom = useRef(true);
    useEffect(() => {
        if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
        atBottom.current = true;
    }, [lastId]);

    // Photos load after the text, so scroll down again if the reader was at the bottom.
    const keepAtBottom = () => {
        if (atBottom.current && scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
    };
    const trackScroll = (e) => {
        const el = e.currentTarget;
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    };

    const toggleArchive = () => router.patch(route('messages.archive', conversation.id), { archived: !conversation.archived });

    return (
        <AuthenticatedLayout header={<h1 className="text-2xl font-bold text-gray-900" style={FONT_HEAD}>Messages</h1>}>
            <Head title={'Messages with ' + name} />

            <div className="px-6 pb-12 pt-6 sm:px-8">
                <div className="grid h-[75vh] min-h-[30rem] overflow-hidden rounded-3xl border-[1.5px] border-black bg-white grid-cols-[minmax(0,1fr)] md:grid-cols-[22rem_minmax(0,1fr)]">
                    <div className="hidden min-h-0 border-r border-black/20 md:block">
                        <ConversationList conversations={conversations} activeId={conversation.id} archivedCount={archivedCount} />
                    </div>

                    <div className="flex min-h-0 flex-col">
                        <div className="flex items-center gap-3 border-b border-black/20 px-4 py-3">
                            <Link href={route('messages.index')} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-3xl leading-none hover:bg-gray-100 md:hidden" aria-label="All messages">&lsaquo;</Link>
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

                        <div ref={scroller} onScroll={trackScroll} className="min-h-0 flex-1 overflow-y-auto bg-[#EEF7F7] px-4 py-4" aria-live="polite">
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
                                        <Bubble m={m} endsGroup={row.endsGroup} name={name} conversationId={conversation.id} onOpenPhoto={setViewing} onPhotoLoad={keepAtBottom} />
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

            {viewing && <PhotoViewer src={viewing} onClose={() => setViewing(null)} />}
        </AuthenticatedLayout>
    );
}
