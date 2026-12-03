'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FullscreenDocument = Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
};

/**
 * Fullscreen for one element. Uses the Fullscreen API where it exists (Esc is handled by the browser) and a fixed
 * full-window overlay where it does not (iPhone Safari), with its own Esc handling and page scroll lock.
 * Focus goes back to `toggleRef` when fullscreen ends, however it ended.
 */
export function useFullscreen(
    targetRef: RefObject<HTMLElement | null>,
    toggleRef: RefObject<HTMLElement | null>,
) {
    const [native, setNative] = useState(false);
    const [overlay, setOverlay] = useState(false);
    const active = native || overlay;
    const wasActive = useRef(false);

    useEffect(() => {
        const doc = document as FullscreenDocument;
        const sync = () => setNative((doc.fullscreenElement ?? doc.webkitFullscreenElement) === targetRef.current);
        document.addEventListener('fullscreenchange', sync);
        document.addEventListener('webkitfullscreenchange', sync);
        return () => {
            document.removeEventListener('fullscreenchange', sync);
            document.removeEventListener('webkitfullscreenchange', sync);
        };
    }, [targetRef]);

    useEffect(() => {
        if (wasActive.current && !active) toggleRef.current?.focus();
        wasActive.current = active;
    }, [active, toggleRef]);

    useEffect(() => {
        if (!overlay) return;
        const onKey = (e: KeyboardEvent) => {
            // Something inside (the status panel) may have used Esc already.
            if (e.key === 'Escape' && !e.defaultPrevented) setOverlay(false);
        };
        document.addEventListener('keydown', onKey);
        const root = document.documentElement;
        const previous = root.style.overflow;
        root.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            root.style.overflow = previous;
        };
    }, [overlay]);

    const enter = useCallback(async () => {
        const el = targetRef.current as FullscreenElement | null;
        if (!el) return;
        const request = el.requestFullscreen ?? el.webkitRequestFullscreen;
        if (!request) {
            setOverlay(true);
            return;
        }
        try {
            await request.call(el);
        } catch {
            setOverlay(true);
        }
    }, [targetRef]);

    const exit = useCallback(async () => {
        const doc = document as FullscreenDocument;
        if (doc.fullscreenElement ?? doc.webkitFullscreenElement) {
            try {
                await (doc.exitFullscreen ?? doc.webkitExitFullscreen)?.call(doc);
            } catch {
                // The change event still tells us the real state.
            }
        }
        setOverlay(false);
    }, []);

    const toggle = useCallback(() => void (active ? exit() : enter()), [active, enter, exit]);

    return { active, toggle };
}
