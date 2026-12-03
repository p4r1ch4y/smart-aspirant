'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Height in px that makes `ref` end at the bottom of the visible page: window height minus where the element
 * starts and minus the bottom padding of its <main> (which already reserves the phone tab bar and safe area).
 * Null until measured, so callers keep a CSS height for the first paint. Re-measures when the page above it
 * changes (a banner is dismissed, the window is resized).
 */
export function useFillViewport(ref: RefObject<HTMLElement | null>, enabled: boolean, minHeight: number): number | null {
    const [height, setHeight] = useState<number | null>(null);

    useEffect(() => {
        const el = ref.current;
        if (!enabled || !el) return;
        const main = el.closest('main');
        const measure = () => {
            const top = el.getBoundingClientRect().top + window.scrollY;
            const bottom = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0;
            setHeight(Math.max(minHeight, Math.floor(window.innerHeight - top - bottom)));
        };
        // The observer reports once when it starts observing, which gives the first measurement.
        const observer = new ResizeObserver(measure);
        observer.observe(main ?? document.documentElement);
        window.addEventListener('resize', measure);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [ref, enabled, minHeight]);

    return height;
}
