'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { documentTitleForPath, titleForPath } from './navConfig';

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
        // Next re-applies the static metadata title while the page hydrates, so keep restoring ours.
        const apply = () => {
            if (document.title !== title) document.title = title;
        };
        apply();
        const observer = new MutationObserver(apply);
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
