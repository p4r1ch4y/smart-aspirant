// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { A2uiSurfaceView, APP_CATALOG_ID, appCatalog, checkMessages, createA2uiSession, type A2uiMessage } from '@/a2ui';
import {
    INTRO_DONE_ACTION, INTRO_SEEN_SETTING, INTRO_SLIDES, INTRO_SURFACE_ID, introComponents, shouldAutoOpenIntro,
} from '@/a2ui/surfaces/intro';
import { getDb } from '@/db/db';
import { getSetting } from '@/db/repo';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// jsdom has no modal dialogs; the browser check covers the real one.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };

const messages = (hasTargets: boolean): A2uiMessage[] => [
    { version: '1.0', createSurface: { surfaceId: INTRO_SURFACE_ID, catalogId: APP_CATALOG_ID } },
    { version: '1.0', updateComponents: { surfaceId: INTRO_SURFACE_ID, components: introComponents(hasTargets) } },
];

let root: Root | null = null;
let host: HTMLElement | null = null;
beforeEach(async () => {
    push.mockClear();
    const db = getDb()!;
    await Promise.all(db.tables.map((t) => t.clear()));
});
afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
});

async function mount(node: ReturnType<typeof createElement>) {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => root!.render(node));
    return host;
}

const button = (el: HTMLElement, text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);

describe('intro content and first-run rule', () => {
    it('has four short slides that pass validation', () => {
        expect(INTRO_SLIDES).toHaveLength(4);
        for (const s of INTRO_SLIDES) {
            expect(s.body.length, s.id).toBeLessThanOrEqual(140);
            for (const p of s.points) expect(p.length, p).toBeLessThanOrEqual(80);
        }
        expect(checkMessages(messages(false), [appCatalog])).toBeNull();
        expect(createA2uiSession({ catalogs: [appCatalog] }).process(messages(true))).toBe(true);
    });

    it('opens by itself only for a new user who has not seen it', () => {
        expect(shouldAutoOpenIntro(false, false)).toBe(true);
        expect(shouldAutoOpenIntro(true, false)).toBe(false);
        expect(shouldAutoOpenIntro(false, true)).toBe(false);
        expect(shouldAutoOpenIntro(undefined, false)).toBe(false);
        expect(shouldAutoOpenIntro(false, undefined)).toBe(false);
    });
});

describe('intro carousel', () => {
    it('steps with Next, Back and arrow keys, then finishes', async () => {
        const onAction = vi.fn();
        const session = createA2uiSession({ catalogs: [appCatalog], onAction });
        session.process(messages(false));
        const el = await mount(createElement(A2uiSurfaceView, { session, surfaceId: INTRO_SURFACE_ID, fallback: 'FALLBACK' }));

        const slides = [...el.querySelectorAll('[aria-roledescription="slide"]')];
        expect(slides).toHaveLength(4);
        const visible = () => slides.findIndex((s) => s.getAttribute('aria-hidden') === 'false');
        expect(visible()).toBe(0);
        expect(button(el, 'Back')).toBeUndefined();
        expect(el.querySelector('[aria-live="polite"]')?.textContent).toBe('Slide 1 of 4');

        await act(async () => button(el, 'Next')!.click());
        expect(visible()).toBe(1);
        await act(async () => button(el, 'Back')!.click());
        expect(visible()).toBe(0);

        const region = el.querySelector('[aria-roledescription="carousel"]')!;
        await act(async () => region.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
        await act(async () => region.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
        expect(visible()).toBe(2);
        await act(async () => (el.querySelector('button[aria-label="Go to slide 4"]') as HTMLElement).click());
        expect(visible()).toBe(3);
        expect(el.querySelector('button[aria-label="Go to slide 4"]')?.getAttribute('aria-current')).toBe('step');

        expect(button(el, 'Next')).toBeUndefined();
        await act(async () => button(el, 'Pick your exam')!.click());
        expect(onAction).toHaveBeenCalledOnce();
        expect(onAction.mock.calls[0][0]).toMatchObject({ name: INTRO_DONE_ACTION, context: { next: 'pick-exam' } });
    });
});

describe('IntroTour', () => {
    it('stores intro.seen and goes to exam picking when finished by a new user', async () => {
        const { IntroTour } = await import('@/components/intro/IntroTour');
        const onClose = vi.fn();
        const el = await mount(createElement(IntroTour, { open: true, onClose, hasTargets: false }));
        await act(async () => (el.querySelector('button[aria-label="Go to slide 4"]') as HTMLElement).click());
        await act(async () => button(el, 'Pick your exam')!.click());
        await vi.waitFor(async () => expect(await getSetting(INTRO_SEEN_SETTING, false)).toBe(true));
        expect(onClose).toHaveBeenCalled();
        expect(push).toHaveBeenCalledWith('/welcome');
    });

    it('counts closing the sheet as skip: stored as seen, no navigation', async () => {
        const { IntroTour } = await import('@/components/intro/IntroTour');
        const onClose = vi.fn();
        const el = await mount(createElement(IntroTour, { open: true, onClose, hasTargets: true }));
        const close = el.querySelector('dialog button[aria-label]') as HTMLButtonElement;
        expect(close).not.toBeNull();
        await act(async () => close.click());
        await vi.waitFor(async () => expect(await getSetting(INTRO_SEEN_SETTING, false)).toBe(true));
        expect(onClose).toHaveBeenCalled();
        expect(push).not.toHaveBeenCalled();
    });
});
