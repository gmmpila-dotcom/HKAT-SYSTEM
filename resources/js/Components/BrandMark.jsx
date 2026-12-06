import HkatLogo from '@/Components/HkatLogo';

// The HKAT logo with its wordmark.
//   <BrandMark />                         row: flower + "HAPPY KID / ARTS & TUTORIALS"
//   <BrandMark variant="row" divider />   row with a second "HKAT / Art & tutoring" block
//   <BrandMark variant="stack" />         centered: flower, wordmark, ◇ rule, tagline
//   <BrandMark variant="stack" compact /> the same, smaller (sign-in pages)
export default function BrandMark({ variant = 'row', divider = false, compact = false, tagline = 'Art & tutoring studio', className = '' }) {
    if (variant === 'stack') {
        return (
            <div className={'flex flex-col items-center text-center ' + className}>
                <span className={'relative flex items-center justify-center ' + (compact ? 'h-14 w-14' : 'h-20 w-20')}>
                    <span className="absolute inset-0 rounded-full bg-[#B3DFDF]/40 blur-xl" aria-hidden="true" />
                    <HkatLogo className={'relative drop-shadow-sm ' + (compact ? 'h-12 w-12' : 'h-16 w-16')} />
                </span>
                <span className={'font-display font-bold uppercase leading-[1.05] tracking-[0.18em] text-[#1c1c1c] ' + (compact ? 'mt-2 text-[1.2rem]' : 'mt-3 text-[1.65rem]')}>
                    Happy Kid
                    <span className="block text-[0.8em] tracking-[0.2em]">Arts &amp; Tutorials</span>
                </span>
                <span className={'flex items-center gap-2 text-[#006B6B] ' + (compact ? 'mt-2 w-36' : 'mt-3 w-44')} aria-hidden="true">
                    <span className="h-px flex-1 bg-[#006B6B]/40" />
                    <span className="h-2 w-2 rotate-45 border border-[#006B6B]" />
                    <span className="h-px flex-1 bg-[#006B6B]/40" />
                </span>
                {tagline && <span className={'font-semibold uppercase tracking-[0.28em] text-[#006B6B] ' + (compact ? 'mt-1.5 text-[10px]' : 'mt-2 text-[11px]')}>{tagline}</span>}
            </div>
        );
    }

    return (
        <span className={'flex min-w-0 items-center gap-2.5 ' + className}>
            <HkatLogo className="h-10 w-10 shrink-0" />
            <span className="font-display min-w-0 uppercase leading-[1.05] tracking-[0.14em] text-[#1c1c1c]">
                <span className="block truncate text-[15px] font-bold">Happy Kid</span>
                <span className="block truncate text-[11px] font-semibold tracking-[0.16em]">Arts &amp; Tutorials</span>
            </span>
            {divider && (
                <span className="hidden items-center gap-3 xl:flex">
                    <span className="h-9 w-px bg-black/20" aria-hidden="true" />
                    <span className="leading-tight">
                        <span className="font-display block text-lg font-bold tracking-wide text-[#1c1c1c]">HKAT</span>
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#006B6B]">{tagline}</span>
                    </span>
                </span>
            )}
        </span>
    );
}
