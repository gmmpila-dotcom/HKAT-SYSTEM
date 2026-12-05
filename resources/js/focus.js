import { usePage } from '@inertiajs/react';

// Notifications open pages with ?focus=session-12 (or payment-5, subject-Math,
// availability). The layout scrolls to the element with that data-focus value
// and highlights it. Pages with "Show more" lists use useFocus() to open the
// list first, so the item is on screen.

export function focusFrom(url) {
    try {
        return new URL(url, window.location.origin).searchParams.get('focus');
    } catch (error) {
        return null;
    }
}

export function useFocus() {
    return focusFrom(usePage().url);
}

export function highlightFocus(url = window.location.href) {
    const key = focusFrom(url);
    if (!key) return () => {};

    const timers = [];
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let tries = 0;

    const attempt = () => {
        const el = document.querySelector('[data-focus="' + CSS.escape(key) + '"]');
        if (!el) {
            if (++tries < 20) timers.push(setTimeout(attempt, 100));
            return;
        }
        el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        el.classList.remove('hkat-focus');
        void el.offsetWidth; // restart the animation if it's already highlighted
        el.classList.add('hkat-focus');
        timers.push(setTimeout(() => el.classList.remove('hkat-focus'), 4000));
    };

    timers.push(setTimeout(attempt, 60));
    return () => timers.forEach(clearTimeout);
}
