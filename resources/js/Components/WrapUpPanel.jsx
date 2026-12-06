import Modal from '@/Components/Modal';
import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import { confirmAction } from '@/Components/ConfirmDialog';
import { router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const MAX_PHOTOS = 6;
// Errors the layout already shows as a toast.
const GLOBAL_ERRORS = ['session', 'payment', 'database'];

function dayText(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Phone photos are often several MB, and PHP's default upload limit is 2 MB.
// Shrink each photo in the browser (longest side 1600 px, JPEG) before uploading.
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

function PhotoTile({ src, alt, onRemove, caption, onCaption, busy = false }) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-[#8FB27A] bg-white">
            <img src={src} alt={alt} className="h-28 w-full object-cover" />
            <button
                type="button"
                onClick={onRemove}
                disabled={busy}
                aria-label="Remove photo"
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-black bg-white shadow-sm hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
            >
                {busy
                    ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                    : <Icon name="trash" className="h-4 w-4" />}
            </button>
            {onCaption ? (
                <input
                    type="text"
                    value={caption}
                    maxLength={120}
                    onChange={(e) => onCaption(e.target.value)}
                    placeholder="Caption (optional)"
                    aria-label="Caption"
                    className="w-full border-0 border-t border-gray-200 px-2.5 py-1.5 text-sm focus:ring-0"
                />
            ) : (
                <p className="truncate border-t border-gray-200 px-2.5 py-1.5 text-sm text-gray-700">{caption || 'No caption'}</p>
            )}
        </div>
    );
}

// Tutor adds a progress note and up to 6 photos for a completed session.
export default function WrapUpPanel({ session, onClose }) {
    const fileRef = useRef(null);
    const [added, setAdded] = useState([]); // { file, url, caption }
    const [removing, setRemoving] = useState(null);
    const [removeError, setRemoveError] = useState('');
    const saved = session?.photos || [];
    const { data, setData, post, processing, errors, transform, clearErrors } = useForm({
        note: session?.progress_note?.note || '',
    });

    useEffect(() => {
        setData('note', session?.progress_note?.note || '');
        setAdded([]);
        setRemoveError('');
        clearErrors();
    }, [session?.id]);

    useEffect(() => () => added.forEach((a) => URL.revokeObjectURL(a.url)), []);

    if (!session) return <Modal show={false} onClose={onClose} />;

    const room = MAX_PHOTOS - saved.length - added.length;
    const photoError = errors.photos || Object.entries(errors).find(([key]) => key.startsWith('photos.'))?.[1];

    const pick = async (event) => {
        const files = Array.from(event.target.files || []).slice(0, Math.max(room, 0));
        event.target.value = '';
        const ready = await Promise.all(files.map(shrink));
        setAdded((list) => [...list, ...ready.map((file) => ({ file, url: URL.createObjectURL(file), caption: '' }))]);
    };

    const save = (event) => {
        event.preventDefault();
        transform((form) => ({
            ...form,
            photos: added.map((a) => a.file),
            captions: added.map((a) => a.caption),
        }));
        post(route('tutor.sessions.wrap-up', session.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => { setAdded([]); onClose(); },
        });
    };

    const removeSaved = async (photo) => {
        const yes = await confirmAction({
            title: 'Delete this photo?',
            message: 'It will be deleted for good, and the parent won\u2019t see it anymore.',
            confirmLabel: 'Yes, delete photo',
            danger: true,
        });
        if (!yes) return;
        setRemoving(photo.id);
        setRemoveError('');
        router.delete(route('tutor.session-photos.destroy', photo.id), {
            preserveScroll: true,
            onError: (errs) => {
                const key = Object.keys(errs).find((k) => !GLOBAL_ERRORS.includes(k));
                if (key || !Object.keys(errs).length) setRemoveError(errs[key] || 'The photo couldn’t be removed. Please try again.');
            },
            onFinish: () => setRemoving(null),
        });
    };

    // Closing without saving drops new photos and note changes, so ask first.
    const changed = added.length > 0 || data.note.trim() !== (session.progress_note?.note || '').trim();
    const requestClose = async () => {
        if (processing) return;
        if (changed) {
            const yes = await confirmAction({
                title: 'Close without saving?',
                message: added.length > 0
                    ? 'The ' + (added.length === 1 ? 'new photo' : added.length + ' new photos') + ' and any note changes will not be saved.'
                    : 'Your note changes will not be saved.',
                confirmLabel: 'Yes, discard',
                cancelLabel: 'Keep editing',
                danger: true,
            });
            if (!yes) return;
        }
        added.forEach((a) => URL.revokeObjectURL(a.url));
        setAdded([]);
        onClose();
    };

    return (
        <Modal show onClose={requestClose} maxWidth="2xl">
            <form onSubmit={save}>
                <div className="flex items-start justify-between gap-3 border-b-[1.5px] border-black bg-[#B3DFDF] px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold sm:text-2xl">
                            Wrap up: {session.subject} with {session.student_profile ? session.student_profile.student_name : 'your student'}
                        </h2>
                        <p className="text-gray-700">{dayText(session.session_date)} &middot; The parent sees this on Progress and in the Gallery.</p>
                    </div>
                    <button type="button" onClick={requestClose} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black bg-white hover:bg-gray-50">
                        <Icon name="close" className="h-5 w-5" />
                    </button>
                </div>

                <div className="space-y-5 px-5 py-5 sm:px-6">
                    <label className="block">
                        <span className="text-lg font-semibold">Progress note</span>
                        <textarea
                            rows={3}
                            value={data.note}
                            onChange={(e) => setData('note', e.target.value)}
                            placeholder="What did they learn today, and what's next?"
                            className="mt-1 block w-full rounded-2xl border border-black px-4 py-3 focus:border-[#006B6B] focus:ring-[#006B6B]"
                        />
                        {errors.note && <span className="mt-1 block text-sm text-red-700">{errors.note}</span>}
                    </label>

                    <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-lg font-semibold">Photos from this session</span>
                            <span className="text-sm text-gray-700">{saved.length + added.length} of {MAX_PHOTOS} &middot; JPG, PNG or WebP, up to 5 MB each</span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {saved.map((photo) => (
                                <PhotoTile key={'s' + photo.id} src={photo.url} alt={photo.caption || 'Session photo'} caption={photo.caption} busy={removing === photo.id} onRemove={() => removeSaved(photo)} />
                            ))}
                            {added.map((item, index) => (
                                <PhotoTile
                                    key={item.url}
                                    src={item.url}
                                    alt={item.file.name}
                                    caption={item.caption}
                                    onCaption={(value) => setAdded((list) => list.map((a, i) => (i === index ? { ...a, caption: value } : a)))}
                                    onRemove={() => { URL.revokeObjectURL(item.url); setAdded((list) => list.filter((_, i) => i !== index)); }}
                                />
                            ))}
                            {room > 0 && (
                                <button
                                    type="button"
                                    onClick={() => fileRef.current && fileRef.current.click()}
                                    className="flex min-h-[9rem] flex-col items-center justify-center gap-1 rounded-2xl border-[1.5px] border-dashed border-[#006B6B] bg-[#F3FAF9] font-semibold text-[#006B6B] hover:bg-[#EAF1D1]"
                                >
                                    <Icon name="camera" className="h-7 w-7" strokeWidth={1.8} />
                                    Add photos
                                </button>
                            )}
                        </div>
                        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pick} className="hidden" />
                        {photoError && <p className="mt-1 text-sm text-red-700" role="alert">{photoError}</p>}
                        {removeError && <p className="mt-1 text-sm text-red-700" role="alert">{removeError}</p>}
                        <p className="mt-2 text-sm text-gray-700">Only take photos of the child&rsquo;s work or the lesson. Photos are only shared with this child&rsquo;s parent.</p>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-black/15 px-5 py-4 sm:px-6">
                    <Button variant="secondary" onClick={requestClose} disabled={processing}>{changed ? 'Cancel' : 'Skip for now'}</Button>
                    <Button type="submit" icon="check" busy={processing} busyLabel="Saving...">Save note &amp; photos</Button>
                </div>
            </form>
        </Modal>
    );
}
