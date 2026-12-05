import ConversationList from '@/Components/ConversationList';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePoll } from '@inertiajs/react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };

export default function Index({ conversations = [], archivedView = false, archivedCount = 0, status = null }) {
    // New messages and unread counts show up without refreshing the page.
    usePoll(8000, { only: ['conversations', 'archivedCount'] });

    return (
        <AuthenticatedLayout header={<h1 className="text-2xl font-bold text-gray-900" style={FONT_HEAD}>Messages</h1>}>
            <Head title="Messages" />

            <div className="px-6 pb-12 pt-6 sm:px-8">
                {status === 'conversation-archived' && (
                    <p className="mb-4 rounded-2xl border border-black bg-[#EAF1D1] px-4 py-2">Chat archived. It comes back if a new message arrives.</p>
                )}
                <div className="grid h-[70vh] min-h-[28rem] overflow-hidden rounded-3xl border-[1.5px] border-black bg-white grid-cols-[minmax(0,1fr)] md:grid-cols-[22rem_minmax(0,1fr)]">
                    <div className="min-h-0 border-black/20 md:border-r">
                        <ConversationList conversations={conversations} archivedView={archivedView} archivedCount={archivedCount} />
                    </div>
                    <div className="hidden items-center justify-center bg-[#EAF1D1] p-8 text-center text-gray-800 md:flex">
                        <div>
                            <div className="text-2xl" style={FONT_HEAD}>Your messages</div>
                            <p className="mt-1">Pick a chat on the left to read and reply.</p>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
