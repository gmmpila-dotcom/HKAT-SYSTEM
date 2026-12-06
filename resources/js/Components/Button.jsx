import { Link } from '@inertiajs/react';
import Icon from '@/Components/Icon';

// One button look for the logged-in app. Colors are the existing HKAT palette.
//   <Button onClick={...}>Save</Button>
//   <Button variant="secondary" icon="plus">Add</Button>
//   <Button href={route('...')} variant="soft">Open</Button>
//   <Button busy={processing} busyLabel="Saving...">Save</Button>
const VARIANTS = {
    primary: 'border-transparent bg-[#006B6B] text-white hover:bg-[#005555]',
    soft: 'border-black bg-[#B3DFDF] text-[#1c1c1c] hover:bg-[#9fd3d3]',
    secondary: 'border-black bg-white text-[#1c1c1c] hover:bg-gray-50',
    danger: 'border-transparent bg-[#B42318] text-white hover:bg-[#931c13]',
    dangerOutline: 'border-[#B42318] bg-white text-[#B42318] hover:bg-red-50',
    ghost: 'border-transparent bg-transparent text-[#1c1c1c] hover:bg-black/5',
};

const SIZES = {
    sm: 'min-h-[36px] px-3.5 py-1.5 text-sm gap-1.5',
    md: 'min-h-[42px] px-5 py-2 text-sm gap-2',
    lg: 'min-h-[48px] px-6 py-2.5 text-base gap-2',
};

export function buttonClasses({ variant = 'primary', size = 'md', className = '' } = {}) {
    return (
        'inline-flex items-center justify-center whitespace-nowrap rounded-full border-[1.5px] font-semibold transition-colors ' +
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006B6B] focus-visible:ring-offset-2 ' +
        'disabled:cursor-not-allowed disabled:opacity-50 ' +
        `${VARIANTS[variant] ?? VARIANTS.primary} ${SIZES[size] ?? SIZES.md} ${className}`
    );
}

export default function Button({
    variant = 'primary',
    size = 'md',
    icon,
    href,
    busy = false,
    busyLabel,
    disabled,
    className = '',
    children,
    type = 'button',
    ...props
}) {
    const classes = buttonClasses({ variant, size, className });
    const content = (
        <>
            {busy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
            ) : (
                icon && <Icon name={icon} className="h-4 w-4 shrink-0" strokeWidth={2} />
            )}
            {busy && busyLabel ? busyLabel : children}
        </>
    );

    if (href) {
        return <Link href={href} className={classes} {...props}>{content}</Link>;
    }

    return (
        <button type={type} className={classes} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>
            {content}
        </button>
    );
}
