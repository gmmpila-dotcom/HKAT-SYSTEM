import ConversationList from '@/Components/ConversationList';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Icon from '@/Components/Icon';
import { Head, usePoll } from '@inertiajs/react';

export default function Index({ conversations = [], archivedView = false, archivedCount = 0, status = null }) {
    // New messages and unread counts show up without refreshing the page.
    usePoll(8000, { only: ['conversations', 'archivedCount'] });

    return (
        <AuthenticatedLayout header={<h1 className="font-display text-2xl font-bold text-gray-900">Messages</h1>}>
            <Head title="Messages" />

            <div className="px-4 pb-6 pt-2 sm:px-6 sm:pb-12 sm:pt-4 lg:px-8">
                {status === 'conversation-archived' && (
                    <p className="mb-4 flex items-center gap-2 rounded-2xl border-[1.5px] border-black bg-[#EAF1D1] px-4 py-2" role="status"><Icon name="checkCircle" className="h-5 w-5 shrink-0 text-[#006B6B]" />Chat archived. It comes back if a new message arrives.</p>
                )}
                <div className="grid h-[calc(100dvh-13rem)] min-h-[24rem] overflow-hidden sm:h-[70vh] sm:min-h-[28rem] rounded-3xl border-[1.5px] border-black bg-white grid-cols-[minmax(0,1fr)] md:grid-cols-[22rem_minmax(0,1fr)]">
                    <div className="min-h-0 border-black/20 md:border-r">
                        <ConversationList conversations={conversations} archivedView={archivedView} archivedCount={archivedCount} />
                    </div>
                    <div className="hidden items-center justify-center bg-[#EAF1D1] p-8 text-center text-gray-800 md:flex">
                        <div className="flex flex-col items-center">
                            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-black bg-white text-[#006B6B]">
                                <Icon name="chat" className="h-7 w-7" />
                            </span>
                            <div className="font-display text-2xl">Your messages</div>
                            <p className="mt-1">Pick a chat on the left to read and reply.</p>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
