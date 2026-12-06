// @vitest-environment jsdom
// Regression, 2026-12-06 (user report): the "Install app" prompt came back on every page load,
// even after "Not now" and after installing the app.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InstallPrompt, { INSTALL_PROMPT_DELAY_MS } from '@/components/InstallPrompt';
import {
    INSTALL_STATE_KEY, __resetInstallStoreForTests, readInstallState, shouldOfferFloatingPrompt,
} from '@/utils/installPrompt';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLElement | null = null;
let standalone = false;

beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    standalone = false;
    window.matchMedia = ((q: string) => ({ matches: standalone && q.includes('standalone'), media: q, addEventListener() {}, removeEventListener() {} })) as never;
    __resetInstallStoreForTests();
});

afterEach(() => {
    act(() => root?.unmount());
    host?.remove();
    root = null;
    host = null;
    vi.useRealTimers();
});

/** Simulates a page load: mount the prompt, the browser fires beforeinstallprompt, wait the delay. */
async function pageLoad(outcome: 'accepted' | 'dismissed' = 'dismissed') {
    act(() => root?.unmount());
    host?.remove();
    __resetInstallStoreForTests();
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
    await act(async () => root!.render(createElement(InstallPrompt)));
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
        prompt: vi.fn(async () => {}),
        userChoice: Promise.resolve({ outcome }),
    });
    await act(async () => { window.dispatchEvent(e); });
    await act(async () => { vi.advanceTimersByTime(INSTALL_PROMPT_DELAY_MS + 10); });
    return e;
}

const visible = () => !!host?.querySelector('[role="dialog"]');
const click = async (text: string) => {
    const b = [...host!.querySelectorAll('button')].find((x) => x.textContent?.trim().endsWith(text))!;
    await act(async () => { b.click(); });
};

describe('install prompt', () => {
    it('shows once after the delay for a first-time visitor, and suppresses the browser bar', async () => {
        const e = await pageLoad();
        expect(e.defaultPrevented).toBe(true);
        expect(visible()).toBe(true);
        const text = host!.textContent ?? '';
        for (const s of ['Install Smart Aspirant', 'Works offline', 'Maybe later', 'Install app', 'install any time from Settings']) expect(text, s).toContain(s);
    });

    it('"Maybe later" (formerly "Not now") hides it on every later page load', async () => {
        await pageLoad();
        await click('Maybe later');
        expect(visible()).toBe(false);
        expect(localStorage.getItem(INSTALL_STATE_KEY)).toBe('dismissed');
        await pageLoad();
        expect(visible()).toBe(false);
        await pageLoad();
        expect(visible()).toBe(false);
    });

    it('installing through the prompt hides it for good', async () => {
        const e = await pageLoad('accepted');
        await click('Install app');
        await act(async () => { await Promise.resolve(); });
        expect(e.prompt).toHaveBeenCalledOnce();
        expect(readInstallState()).toBe('installed');
        await pageLoad();
        expect(visible()).toBe(false);
    });

    it('installing from the browser menu (appinstalled) hides it for good', async () => {
        await pageLoad();
        await act(async () => { window.dispatchEvent(new Event('appinstalled')); });
        expect(readInstallState()).toBe('installed');
        await pageLoad();
        expect(visible()).toBe(false);
    });

    it('never shows inside the installed app', async () => {
        standalone = true;
        await pageLoad();
        expect(visible()).toBe(false);
    });

    it('waits until an open dialog (the first-visit tour) is closed', async () => {
        const dlg = document.createElement('dialog');
        dlg.setAttribute('open', '');
        document.body.appendChild(dlg);
        await pageLoad();
        expect(visible()).toBe(false);
        await act(async () => { vi.advanceTimersByTime(5000); });
        expect(visible()).toBe(false);
        dlg.remove();
        await act(async () => { vi.advanceTimersByTime(1100); });
        expect(visible()).toBe(true);
    });

    it('decision rule', () => {
        expect(shouldOfferFloatingPrompt(null, false)).toBe(true);
        expect(shouldOfferFloatingPrompt('dismissed', false)).toBe(false);
        expect(shouldOfferFloatingPrompt('installed', false)).toBe(false);
        expect(shouldOfferFloatingPrompt(null, true)).toBe(false);
    });
});
