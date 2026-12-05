import Modal from '@/Components/Modal';
import { useCallback, useEffect, useRef, useState } from 'react';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };

/**
 * One "Are you sure?" pop-up for the whole system.
 *
 *   const [confirm, confirmDialog] = useConfirm();
 *   if (!(await confirm({ title: 'Cancel this session?', confirmLabel: 'Yes, cancel session', danger: true }))) return;
 *   ...
 *   return (<>... {confirmDialog}</>);
 *
 * "Go back" comes first, so it is the one that has focus: pressing Enter or
 * Esc by accident never does the risky thing.
 *
 * With choices: [{ label, value }, ...] it shows one button per choice and
 * resolves with the chosen value (or false for "Go back").
 */
export function useConfirm() {
    const [request, setRequest] = useState(null);
    const last = useRef({});

    const confirm = useCallback((options) => new Promise((resolve) => {
        last.current = options;
        setRequest({ resolve });
    }), []);

    const answer = (value) => {
        request?.resolve(value);
        setRequest(null);
    };

    const dialog = (
        <ConfirmDialog
            show={request !== null}
            {...last.current}
            onConfirm={(value = true) => answer(value)}
            onCancel={() => answer(false)}
        />
    );

    return [confirm, dialog];
}

// One shared pop-up, placed in the layout, so any button on any page can ask:
//   if (!(await confirmAction({ title: 'Delete this photo?', ... }))) return;
let host = null;

export function confirmAction(options) {
    if (!host) return Promise.resolve(window.confirm(options.title));
    return host(options);
}

export function ConfirmHost() {
    const [confirm, dialog] = useConfirm();

    useEffect(() => {
        host = confirm;
        return () => { if (host === confirm) host = null; };
    }, [confirm]);

    return dialog;
}

export default function ConfirmDialog({
    show,
    title,
    message,
    details = [],
    confirmLabel = 'Yes, continue',
    cancelLabel = 'Go back',
    danger = false,
    choices = null,
    onConfirm,
    onCancel,
}) {
    return (
        <Modal show={show} onClose={onCancel} maxWidth="md">
            <div role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-message">
                <div className={'border-b border-black/20 px-6 py-4 ' + (danger ? 'bg-[#FDE2DC]' : 'bg-[#B3DFDF]')}>
                    <h2 id="confirm-title" className="text-2xl font-bold" style={FONT_HEAD}>{title}</h2>
                </div>
                <div id="confirm-message" className="space-y-3 px-6 py-5 text-base text-gray-900">
                    {message && <p>{message}</p>}
                    {details.length > 0 && (
                        <dl className="rounded-2xl border border-black/20 bg-[#F7FAF0] px-4 py-3 text-sm">
                            {details.map(([label, value]) => (
                                <div key={label} className="flex justify-between gap-4 py-0.5">
                                    <dt className="text-gray-600">{label}</dt>
                                    <dd className="text-right font-semibold">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </div>
                <div className="flex flex-wrap justify-end gap-3 border-t border-black/15 px-6 py-4">
                    <button
                        type="button"
                        autoFocus
                        onClick={onCancel}
                        className="rounded-full border-[1.5px] border-black bg-white px-5 py-2 font-semibold hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B]"
                    >
                        {cancelLabel}
                    </button>
                    {(choices || [{ label: confirmLabel, value: true }]).map((choice) => (
                        <button
                            key={choice.label}
                            type="button"
                            onClick={() => onConfirm(choice.value)}
                            className={
                                'rounded-full px-5 py-2 font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ' +
                                (danger ? 'bg-[#B42318] hover:bg-[#912018] focus-visible:ring-[#B42318]' : 'bg-[#006B6B] hover:bg-[#005555] focus-visible:ring-[#006B6B]')
                            }
                        >
                            {choice.label}
                        </button>
                    ))}
                </div>
            </div>
        </Modal>
    );
}
