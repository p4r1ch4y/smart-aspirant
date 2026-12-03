'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { APP_NAME, documentTitleForPath, titleForPath } from './navConfig';

export const MAIN_ID = 'main-content';

/**
 * Keeps the tab title in step with the route, tells screen readers which page they landed on and
 * moves focus to the content after a navigation so keyboard users do not have to tab through the menu again.
 */
export function RouteAnnouncer() {
    const pathname = usePathname();
    const firstRender = useRef(true);

    useEffect(() => {
        const title = documentTitleForPath(pathname);
        document.title = title;
        // Next re-applies the static metadata title (APP_NAME) while the page hydrates, so restore ours
        // when that happens. Any other title is left alone: the Focus timer shows its countdown there.
        const restore = () => {
            if (document.title !== title && (document.title === APP_NAME || document.title === '')) document.title = title;
        };
        const observer = new MutationObserver(restore);
        observer.observe(document.head, { childList: true, subtree: true, characterData: true });

        if (firstRender.current) {
            firstRender.current = false;
        } else {
            document.getElementById(MAIN_ID)?.focus({ preventScroll: true });
        }
        return () => observer.disconnect();
    }, [pathname]);

    return (
        <p role="status" aria-live="polite" className="sr-only">
            {titleForPath(pathname)}
        </p>
    );
}
