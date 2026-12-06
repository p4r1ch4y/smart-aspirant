/**
 * When to offer "Install app", and a small shared store for the browser's install event.
 *
 * The prompt used to reappear on every page load: "Not now" was only React state, and an
 * installed app was never detected (user report, 2026-12-06). Now:
 * - "Not now" is remembered on this device and the floating prompt never comes back;
 *   Settings still offers "Install app" for anyone who changes their mind.
 * - Running as an installed app (display-mode standalone, or iOS navigator.standalone), or a
 *   browser `appinstalled` event, hides it for good.
 * localStorage, not IndexedDB: the check must be synchronous so the prompt never flashes.
 */

export const INSTALL_STATE_KEY = 'aspirant_install_prompt';
export type InstallState = 'dismissed' | 'installed';

export interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

export function readInstallState(storage: Pick<Storage, 'getItem'> | null = safeStorage()): InstallState | null {
    try {
        const v = storage?.getItem(INSTALL_STATE_KEY);
        return v === 'dismissed' || v === 'installed' ? v : null;
    } catch {
        return null;
    }
}

export function writeInstallState(state: InstallState, storage: Pick<Storage, 'setItem'> | null = safeStorage()): void {
    try {
        storage?.setItem(INSTALL_STATE_KEY, state);
    } catch {
        // storage blocked (private mode): the prompt simply shows again next time
    }
}

/** True when the page runs as an installed app. */
export function isRunningInstalled(win: Window | undefined = typeof window === 'undefined' ? undefined : window): boolean {
    if (!win) return false;
    const standalone = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']
        .some((m) => win.matchMedia?.(`(display-mode: ${m})`).matches);
    return standalone || (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Whether the floating prompt may appear at all on this device. */
export function shouldOfferFloatingPrompt(state: InstallState | null, runningInstalled: boolean): boolean {
    return state === null && !runningInstalled;
}

function safeStorage(): Storage | null {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
}

// ---- shared install event store (one listener for the floating prompt and Settings) ----

let deferred: BeforeInstallPromptEvent | null = null;
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Starts listening once; safe to call from several components. */
export function startInstallListener(): void {
    if (started || typeof window === 'undefined') return;
    started = true;
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault(); // we show our own prompt (or none)
        deferred = e as BeforeInstallPromptEvent;
        emit();
    });
    window.addEventListener('appinstalled', () => {
        writeInstallState('installed');
        deferred = null;
        emit();
    });
}

export function subscribeInstall(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

export function getDeferredInstall(): BeforeInstallPromptEvent | null {
    return deferred;
}

/** Opens the browser's install dialog. Returns the outcome, or null when it cannot be shown. */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | null> {
    const e = deferred;
    if (!e) return null;
    deferred = null; // an event can be prompted only once
    emit();
    await e.prompt();
    const { outcome } = await e.userChoice;
    writeInstallState(outcome === 'accepted' ? 'installed' : 'dismissed');
    return outcome;
}

/** Test helper: forget the module state. */
export function __resetInstallStoreForTests(): void {
    deferred = null;
    started = false;
    listeners.clear();
}
