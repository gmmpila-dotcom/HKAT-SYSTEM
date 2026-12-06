import Button from '@/Components/Button';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import { fmtTime, initials } from '@/utils/format';
import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

const DOT = ' · ';

function getJson(url) {
    return fetch(url, {
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'same-origin',
    }).then((res) => (res.ok ? res.json() : Promise.reject(res)));
}

function shortDay(value) {
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function Factor({ icon, title, value, note }) {
    return (
        <div className="flex gap-3 rounded-2xl border border-black/20 bg-white px-4 py-3">
            <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-[#006B6B]" />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <span className="font-semibold">{title}</span>
                    <span className="text-sm font-semibold">{value}</span>
                </div>
                <p className="text-sm text-gray-700">{note}</p>
            </div>
        </div>
    );
}

/**
 * Suggests the best free tutor for a pending request.
 *   <AutoAssignModal show={open} onClose={...} />                 choose a request inside
 *   <AutoAssignModal show={open} sessionId={12} onClose={...} />  start on one request
 */
export default function AutoAssignModal({ show = true, sessionId = null, onClose }) {
    return (
        <Modal show={show} onClose={onClose} maxWidth="2xl">
            {show && <AutoAssignBody sessionId={sessionId} onClose={onClose} />}
        </Modal>
    );
}

function AutoAssignBody({ sessionId, onClose }) {
    const [requests, setRequests] = useState(null);
    const [requestId, setRequestId] = useState(sessionId ? String(sessionId) : '');
    const [data, setData] = useState(null);
    const [index, setIndex] = useState(0);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        getJson(route('admin.autoassign.pending'))
            .then((json) => setRequests(json.sessions))
            .catch(() => setError('Could not load the pending requests.'));
    }, []);

    useEffect(() => {
        if (!requestId) {
            setData(null);
            return;
        }
        setError('');
        setIndex(0);
        setData(null);
        getJson(route('admin.sessions.suggestions', requestId))
            .then(setData)
            .catch(() => setError('Could not compare tutors for this request.'));
    }, [requestId]);

    const candidate = data && data.candidates.length > 0 ? data.candidates[index % data.candidates.length] : null;
    const selected = requests && requests.find((r) => String(r.id) === String(requestId));

    const assign = () => {
        setBusy(true);
        router.patch(route('admin.sessions.assign', requestId), { tutor_id: candidate.id }, {
            preserveScroll: true,
            onSuccess: onClose,
            onError: (errors) => setError(Object.values(errors)[0] || 'Could not assign this tutor.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <>
            <div className="flex items-start justify-between gap-4 border-b border-black/20 bg-[#B3DFDF] px-5 py-4 sm:px-6">
                <div className="min-w-0">
                    <h2 className="flex items-center gap-2 font-display text-xl font-bold sm:text-2xl">
                        <Icon name="sparkles" className="h-6 w-6 text-[#006B6B]" />Auto-assign a tutor
                    </h2>
                    <p className="text-sm text-gray-800">
                        {selected
                            ? selected.student + DOT + selected.grade + ' ' + selected.subject + DOT + shortDay(selected.date) + DOT + fmtTime(selected.start) + (data ? DOT + data.session.hours + ' hrs' : '')
                            : 'Choose a pending request to find the best free tutor.'}
                    </p>
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 shrink-0 rounded-full p-2 hover:bg-white/60">
                    <Icon name="close" className="h-5 w-5" strokeWidth={2.2} />
                </button>
            </div>

            <div className="space-y-4 px-5 py-5 sm:px-6">
                {requests === null && !error && <p className="text-gray-700">Loading requests...</p>}
                {requests && requests.length === 0 && <p className="rounded-2xl bg-[#EAF1D1] p-4">No pending requests need a tutor right now.</p>}

                {requests && requests.length > 0 && (
                    <label className="block text-sm font-semibold text-gray-800">Pending request
                        <select
                            value={requestId}
                            onChange={(e) => setRequestId(e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[1.5px] border-black bg-white px-3 py-2.5 text-base font-normal focus:border-[#006B6B] focus:ring-[#006B6B]"
                        >
                            <option value="">Select a pending request...</option>
                            {requests.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.student + DOT + r.subject + DOT + shortDay(r.date) + ' ' + fmtTime(r.start) + (r.tutor ? DOT + 'now with ' + r.tutor : '')}
                                </option>
                            ))}
                        </select>
                    </label>
                )}

                {error && <p role="alert" className="rounded-2xl border border-[#B42318]/40 bg-red-50 p-3 text-sm text-[#7A1F1F]">{error}</p>}
                {requestId && !data && !error && <p className="text-gray-700">Comparing tutors...</p>}

                {data && !candidate && (
                    <p className="rounded-2xl bg-[#FBE7A6] p-4">No tutor is free for this time. All {data.excluded} compared tutors are busy or outside their saved hours.</p>
                )}

                {candidate && (
                    <>
                        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#D6EEF0] p-4">
                            {candidate.photo ? (
                                <img src={candidate.photo} alt="" className="h-14 w-14 rounded-xl border border-black/40 object-cover sm:h-16 sm:w-16" />
                            ) : (
                                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#006B6B] text-xl font-bold text-white sm:h-16 sm:w-16">{initials(candidate.name)}</span>
                            )}
                            <div className="min-w-0 flex-1">
                                <div className="font-display text-xl font-bold">{candidate.name}</div>
                                <div className="text-sm text-gray-700">{candidate.credential || 'Verified tutor'}</div>
                            </div>
                            <span className="rounded-full bg-[#EAF1D1] px-3 py-1 text-sm font-semibold">
                                {index % data.candidates.length === 0 ? 'Best match' : 'Option ' + ((index % data.candidates.length) + 1)}{DOT}{candidate.score}%
                            </span>
                        </div>

                        <p className="text-sm text-gray-700">
                            Compared all {data.compared} verified tutors. {data.excluded > 0 ? data.excluded + ' were left out because they are busy or outside their saved hours. ' : ''}
                            Nothing changes until you assign.
                        </p>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Factor icon="book" title="Subject match" value={candidate.subject.score + '%'} note={candidate.subject.note} />
                            <Factor icon="clock" title="Availability" value={candidate.availability.label} note={candidate.availability.note} />
                            <Factor icon="chart" title="Workload" value={candidate.workload.hours + ' / ' + candidate.workload.cap + ' hrs'} note={candidate.workload.note} />
                            <Factor icon="heart" title="Family history" value={candidate.history.count + ' past ' + (candidate.history.count === 1 ? 'session' : 'sessions')} note={candidate.history.note} />
                        </div>

                        {data.session.location === 'home' && (
                            <p className="rounded-2xl bg-[#EAF1D1] p-3 text-sm">Home-based session. Transportation fare is not included and must be confirmed with the parent before the visit.</p>
                        )}
                    </>
                )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-black/15 px-5 py-4 sm:px-6">
                <Button variant="secondary" onClick={onClose}>Close</Button>
                {candidate && data.candidates.length > 1 && (
                    <Button variant="soft" icon="refresh" onClick={() => setIndex((i) => i + 1)}>Next option</Button>
                )}
                {candidate && (
                    <Button icon="check" busy={busy} busyLabel="Assigning..." onClick={assign}>
                        Assign {candidate.name.split(' ')[0]}
                    </Button>
                )}
            </div>
        </>
    );
}
