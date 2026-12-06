// The HKAT flower logo: ten rainbow petals around a smiling sun.
const PETALS = 10;

export default function HkatLogo({ className = 'h-10 w-10', style }) {
    return (
        <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true">
            {Array.from({ length: PETALS }).map((_, i) => (
                <ellipse
                    key={i}
                    cx="50"
                    cy="22"
                    rx="10"
                    ry="20"
                    fill={`hsl(${(360 / PETALS) * i}, 75%, 58%)`}
                    transform={`rotate(${(360 / PETALS) * i} 50 50)`}
                />
            ))}
            <circle cx="50" cy="50" r="18" fill="#FFD23F" />
            <circle cx="43" cy="47" r="2.2" fill="#2b2b2b" />
            <circle cx="57" cy="47" r="2.2" fill="#2b2b2b" />
            <path d="M42 55 Q50 62 58 55" stroke="#2b2b2b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </svg>
    );
}
