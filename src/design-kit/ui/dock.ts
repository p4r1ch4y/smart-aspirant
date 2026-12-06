'use client';
import { useEffect, type RefObject } from 'react';
/**
 * The docked "Next up" bar sits just above the phone tab bar. It publishes its height as
 * `--dock-h` on the document root (0px when absent) so toasts and nudge cards can sit above it.
 */
export const DOCK_VAR = '--dock-h';
/** Gap between the dock and what sits on top of it, matching the dock's own 0.5rem gap to the tab bar. */
export const DOCK_GAP_PX = 8;
/** Bottom offset for floating phone UI (toasts, nudges): above the tab bar and the docked bar. */
export const ABOVE_NAV_AND_DOCK = 'bottom-[calc(var(--bottom-nav-h,0px)+var(--dock-h,0px)+env(safe-area-inset-bottom,0px)+12px)]';
export const dockOffsetFor = (height: number): string => (height > 0 ? `${Math.round(height) + DOCK_GAP_PX}px` : '0px');
export function setDockOffset(height: number, root: HTMLElement = document.documentElement): void {
    root.style.setProperty(DOCK_VAR, dockOffsetFor(height));
}
/** Keeps `--dock-h` equal to the element's height while it is mounted. */
export function useDockOffset(ref: RefObject<HTMLElement | null>): void {
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => setDockOffset(el.offsetHeight);
        update();
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
        ro?.observe(el);
        return () => {
            ro?.disconnect();
            setDockOffset(0);
        };
    }, [ref]);
}

export const NAV_VAR = '--bottom-nav-h';
export const PHONE_NAV_HEIGHT = '3.5rem';
/** Tab bar height for the viewport: 3.5rem on phones (under 640 px), none from 640 px. */
export const bottomNavFor = (isSmUp: boolean): string => (isSmUp ? '0px' : PHONE_NAV_HEIGHT);
/**
 * The toast container is mounted above the app shell, so it cannot see the shell's own
 * --bottom-nav-h. The shell publishes the same value on the document root so toasts clear the tab bar.
 */
export function usePublishBottomNav(): void {
    useEffect(() => {
        const mq = window.matchMedia('(min-width: 640px)');
        const root = document.documentElement;
        const update = () => root.style.setProperty(NAV_VAR, bottomNavFor(mq.matches));
        update();
        mq.addEventListener('change', update);
        return () => {
            mq.removeEventListener('change', update);
            root.style.removeProperty(NAV_VAR);
        };
    }, []);
}
