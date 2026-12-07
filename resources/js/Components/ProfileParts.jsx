import HkatLogo from '@/Components/HkatLogo';
import Icon from '@/Components/Icon';

// Shared pieces for every tutor-profile view, so the tutor's own "My profile"
// page, the public profile and the admin "tutor details" pop-up look the same.

export const CREDENTIAL_TYPES = [
    ['certification', 'Certifications', 'shield'],
    ['education', 'Education', 'graduate'],
    ['experience', 'Experience', 'clipboard'],
    ['award', 'Awards', 'star'],
];

/** Aqua-to-cream banner across the top of a profile, with a faint HKAT flower. */
export function ProfileCover({ className = 'h-24 sm:h-28', children }) {
    return (
        <div className={'relative overflow-hidden bg-gradient-to-r from-[#B3DFDF] via-[#CDEAEA] to-[#EAF1D1] ' + className}>
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_120%,rgba(255,255,255,0.7),transparent_55%)]" aria-hidden="true" />
            <HkatLogo className="absolute -right-4 -top-8 h-40 w-40 opacity-20 sm:h-44 sm:w-44" />
            {children}
        </div>
    );
}

/** Small letter-spaced heading with a teal icon ("ABOUT", "SUBJECTS", ...). */
export function SectionTitle({ icon, children, action }) {
    return (
        <div className="mb-2.5 flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-gray-600">
                <Icon name={icon} className="h-4 w-4 text-[#006B6B]" />
                {children}
            </h3>
            {action}
        </div>
    );
}

/** Number tile: icon in a cream square, big value, small label. */
export function StatTile({ icon, label, value }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF1D1] text-[#006B6B]">
                <Icon name={icon} className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0 leading-tight">
                <span className="block text-lg font-bold text-[#1c1c1c]">{value}</span>
                <span className="block truncate text-[11px] text-gray-600">{label}</span>
            </span>
        </div>
    );
}

export function VerifiedBadge({ verified = true }) {
    return verified ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#006B6B] bg-[#D6EEF0] px-2.5 py-0.5 text-xs font-semibold text-[#064E50]">
            <Icon name="checkCircle" className="h-3.5 w-3.5" strokeWidth={2.2} />Verified
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-black/30 bg-[#FBE7A6] px-2.5 py-0.5 text-xs font-semibold text-[#5C4400]">
            <Icon name="clock" className="h-3.5 w-3.5" strokeWidth={2.2} />Awaiting verification
        </span>
    );
}

/** Aqua subject pill. Pass onRemove to show a small x button. */
export function SubjectChip({ children, onRemove, removing = false, disabled = false }) {
    return (
        <span className={'inline-flex max-w-full items-center gap-1 rounded-full bg-[#B3DFDF] py-1 text-sm text-[#1c1c1c] ' + (onRemove ? 'pl-3.5 pr-1' : 'px-3.5')}>
            <span className="truncate">{children}</span>
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    disabled={disabled}
                    aria-label={'Remove ' + children}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-white/70 hover:text-black disabled:opacity-50"
                >
                    {removing
                        ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                        : <Icon name="close" className="h-3.5 w-3.5" strokeWidth={2.4} />}
                </button>
            )}
        </span>
    );
}

/**
 * Credentials grouped by type, drawn as a timeline with teal dots.
 * renderActions(item) can add Edit / Remove buttons on each row.
 */
export function CredentialTimeline({ items = [], emptyText, renderActions }) {
    if (items.length === 0) {
        return <p className="rounded-2xl border border-dashed border-black/20 px-4 py-4 text-sm text-gray-600">{emptyText}</p>;
    }
    return (
        <div className="space-y-4">
            {CREDENTIAL_TYPES.map(([type, label, icon]) => {
                const group = items.filter((c) => (c.type || 'experience') === type);
                if (group.length === 0) return null;
                return (
                    <div key={type}>
                        <p className="mb-1.5 text-xs font-semibold text-[#006B6B]">{label}</p>
                        <ol className="relative space-y-3 border-l-2 border-[#B3DFDF] pl-5">
                            {group.map((c) => (
                                <li key={c.id} className="relative flex items-start gap-3">
                                    <span className="absolute -left-[31px] top-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#006B6B] text-white">
                                        <Icon name={icon} className="h-3 w-3" strokeWidth={2.4} />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold leading-snug text-[#1c1c1c]">{c.title}</p>
                                        {(c.organization || c.period) && (
                                            <p className="text-sm text-gray-600">{[c.organization, c.period].filter(Boolean).join(' · ')}</p>
                                        )}
                                        {c.details && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-700">{c.details}</p>}
                                    </div>
                                    {renderActions && <div className="flex shrink-0 gap-1">{renderActions(c)}</div>}
                                </li>
                            ))}
                        </ol>
                    </div>
                );
            })}
        </div>
    );
}

/**
 * Page card used on profile pages: black HKAT frame, white header with an icon
 * tile and a serif title, optional action on the right.
 */
export function ProfileCard({ id, title, icon, subtitle, action, children, bodyClass = 'p-5 sm:p-6' }) {
    return (
        <section id={id} data-focus={id} className="scroll-mt-24 overflow-hidden rounded-3xl border-[1.5px] border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    {icon && (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1D1] text-[#006B6B]">
                            <Icon name={icon} className="h-5 w-5" />
                        </span>
                    )}
                    <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold leading-tight text-[#1c1c1c]">{title}</h2>
                        {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
                    </div>
                </div>
                {action}
            </div>
            <div className={bodyClass}>{children}</div>
        </section>
    );
}
