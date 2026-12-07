import { teacherName } from '@/utils/teacherName';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { fmtTimeRange, formatDate } from '@/utils/format';
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';

function manilaClock(value) {
    return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
}

export default function Room({ room }) {
    const [round, setRound] = useState(0);
    const [ending, setEnding] = useState(false);
    const url = 'https://meet.jit.si/' + room.code;
    const name = encodeURIComponent(JSON.stringify(room.me));
    const embed = url + '#userInfo.displayName=' + name + '&config.prejoinPageEnabled=false';

    const end = async () => {
        const yes = await confirmAction({
            title: 'End this class for everyone?',
            message: 'Everyone in the room will leave, and the session will be marked as finished. You can then add a note and photos for the parent.',
            confirmLabel: 'Yes, end class',
            danger: true,
        });
        if (!yes) return;
        setEnding(true);
        router.post(route('online.end', room.id), {}, { onFinish: () => setEnding(false) });
    };

    return (
        <AuthenticatedLayout
            header={
                <div>
                    <h1 className="font-display text-2xl font-bold text-gray-900">Online class</h1>
                    <p className="text-gray-700">{room.subject} &middot; {room.student} with {teacherName(room.tutor)}</p>
                </div>
            }
        >
            <Head title="Online class" />
            <div className="space-y-4 px-4 pb-12 pt-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-[1.5px] border-black bg-[#EAF1D1] px-5 py-4 sm:px-6">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 font-semibold">
                            <Icon name="calendar" className="h-5 w-5 text-[#006B6B]" />
                            {formatDate(room.date)} &middot; {fmtTimeRange(room.start, room.end)}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-700">
                            {room.started_at ? (
                                <>
                                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#2E8B57]" aria-hidden="true" />
                                    Class started at {manilaClock(room.started_at)}
                                </>
                            ) : (
                                <>
                                    <Icon name="clock" className="h-4 w-4" />
                                    Waiting for the tutor to join
                                </>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" icon="refresh" onClick={() => setRound((n) => n + 1)}>Rejoin video</Button>
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-black bg-white px-3.5 py-1.5 text-sm font-semibold hover:bg-gray-50"
                        >
                            <Icon name="monitor" className="h-4 w-4" strokeWidth={2} /> Open in new window
                        </a>
                        {room.can_end && (
                            <Button size="sm" variant="dangerOutline" onClick={end} busy={ending} busyLabel="Ending...">End class</Button>
                        )}
                    </div>
                </div>
                <div className="overflow-hidden rounded-3xl border-[1.5px] border-black bg-black">
                    <iframe
                        key={round}
                        title="Online class"
                        src={embed}
                        allow="camera; microphone; fullscreen; display-capture; autoplay"
                        className="h-[60vh] min-h-[22rem] w-full sm:h-[70vh]"
                    />
                </div>
                <p className="flex items-start gap-2 text-sm text-gray-700">
                    <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-[#006B6B]" />
                    The free video server disconnects embedded calls after about 5 minutes. Press Rejoin video to reconnect. Allow the camera and microphone when your browser asks.
                </p>
            </div>
        </AuthenticatedLayout>
    );
}
