import Modal from '@/Components/Modal';
import { confirmAction } from '@/Components/ConfirmDialog';
import { router, useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };
const MAX_PHOTOS = 6;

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

function PhotoTile({ src, alt, onRemove, caption, onCaption }) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-[#8FB27A] bg-white">
            <img src={src} alt={alt} className="h-28 w-full object-cover" />
            <button
                type="button"
                onClick={onRemove}
                aria-label="Remove photo"
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-black bg-white hover:bg-gray-100"
            >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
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
    const saved = session?.photos || [];
    const { data, setData, post, processing, errors, transform, clearErrors } = useForm({
        note: session?.progress_note?.note || '',
    });

    useEffect(() => {
        setData('note', session?.progress_note?.note || '');
        setAdded([]);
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
        if (yes) router.delete(route('tutor.session-photos.destroy', photo.id), { preserveScroll: true });
    };

    return (
        <Modal show onClose={onClose} maxWidth="2xl">
            <form onSubmit={save}>
                <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-6 py-4">
                    <div>
                        <h2 className="text-2xl" style={FONT_HEAD}>
                            Wrap up: {session.subject} with {session.student_profile ? session.student_profile.student_name : 'your student'}
                        </h2>
                        <p className="text-gray-700">{dayText(session.session_date)} &middot; The parent sees this on Progress and in the Gallery.</p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black hover:bg-gray-50">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    </button>
                </div>

                <div className="space-y-5 px-6 py-5">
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
                                <PhotoTile key={'s' + photo.id} src={photo.url} alt={photo.caption || 'Session photo'} caption={photo.caption} onRemove={() => removeSaved(photo)} />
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
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                                    Add photos
                                </button>
                            )}
                        </div>
                        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pick} className="hidden" />
                        {photoError && <p className="mt-1 text-sm text-red-700">{photoError}</p>}
                        <p className="mt-2 text-sm text-gray-700">Only take photos of the child&rsquo;s work or the lesson. Photos are only shared with this child&rsquo;s parent.</p>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-3 border-t border-gray-200 px-6 py-4">
                    <button type="button" onClick={onClose} className="rounded-full border border-black bg-white px-5 py-2.5 hover:bg-gray-50">Skip for now</button>
                    <button type="submit" disabled={processing} className="rounded-full border border-[#006B6B] bg-[#006B6B] px-6 py-2.5 font-semibold text-white hover:bg-[#005555] disabled:opacity-60">
                        {processing ? 'Saving...' : 'Save note & photos'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
