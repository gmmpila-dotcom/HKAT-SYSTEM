import Modal from '@/Components/Modal';
import { PRIVACY, TERMS, TERMS_UPDATED } from '@/terms';

const FONT_HEAD = { fontFamily: "'Playfair Display', Georgia, serif" };

function Sections({ sections }) {
    return sections.map((section) => (
        <div key={section.title}>
            <h4 className="mb-1 mt-4 font-semibold">{section.title}</h4>
            <ul className="list-disc space-y-1 pl-5">
                {section.items.map((item, i) => <li key={i}>{item}</li>)}
            </ul>
        </div>
    ));
}

// The Terms and Privacy Notice in a pop-up, so the sign-up form keeps what was typed.
// Without onAgree it is read-only (used from the landing page footer).
export default function TermsModal({ show, tab, onTab, onClose, onAgree, title = 'Before you sign up' }) {
    return (
        <Modal show={show} onClose={onClose} maxWidth="2xl">
            <div className="flex items-center justify-between gap-3 border-b border-black/25 bg-[#B3DFDF] px-5 py-4 sm:px-6">
                <h2 className="text-xl font-bold sm:text-2xl" style={FONT_HEAD}>{title}</h2>
                <button type="button" onClick={onClose} aria-label="Close" className="rounded-full px-2 text-3xl leading-none hover:bg-white/60">&times;</button>
            </div>

            <div className="flex flex-wrap gap-2 px-5 pt-4 sm:px-6" role="tablist">
                {[{ key: 'terms', label: 'Terms and Conditions' }, { key: 'privacy', label: 'Privacy Notice' }].map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.key}
                        onClick={() => onTab(t.key)}
                        className={'rounded-full border border-black px-4 py-1 text-sm ' + (tab === t.key ? 'bg-[#EAF1D1] font-semibold' : 'bg-white hover:bg-gray-50')}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="max-h-[55vh] overflow-y-auto px-5 pb-4 pt-2 text-sm leading-relaxed text-gray-900 sm:px-6">
                <p className="mt-2 text-xs text-gray-600">Last updated {TERMS_UPDATED}</p>
                <Sections sections={tab === 'privacy' ? PRIVACY : TERMS} />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-black/20 px-5 py-4 sm:px-6">
                <button type="button" onClick={onClose} className="rounded-full border border-black px-5 py-2 text-sm hover:bg-gray-50">Close</button>
                {onAgree && (
                    <button type="button" onClick={onAgree} className="rounded-full bg-[#006B6B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#005555]">I agree</button>
                )}
            </div>
        </Modal>
    );
}
