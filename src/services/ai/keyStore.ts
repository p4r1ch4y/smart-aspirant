// The user's own Gemini API key.
//
// Trust rules (keep these true when changing this file):
// - The key lives only in this browser: localStorage ("remember on this
//   device") or sessionStorage ("this session only", cleared when the tab
//   closes). There is no other copy.
// - It is stored under its own storage key, separate from the app state, so
//   it is never part of export, backup, or cloud sync.
// - It is only ever sent from the browser straight to Google's API.

export type KeyPersistence = 'device' | 'session';

const STORAGE_KEY = 'aspirant_gemini_api_key';
export const KEY_CHANGED_EVENT = 'aspirant:gemini-key-changed';

const stores = (): { device: Storage; session: Storage } | null => {
    if (typeof window === 'undefined') return null;
    try {
        return { device: window.localStorage, session: window.sessionStorage };
    } catch {
        return null; // storage blocked (private mode, site data disabled)
    }
};

const notify = () => {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(KEY_CHANGED_EVENT));
};

export function getGeminiKey(): string | null {
    const s = stores();
    if (!s) return null;
    return s.session.getItem(STORAGE_KEY) || s.device.getItem(STORAGE_KEY) || null;
}

export function getKeyPersistence(): KeyPersistence | null {
    const s = stores();
    if (!s) return null;
    if (s.session.getItem(STORAGE_KEY)) return 'session';
    if (s.device.getItem(STORAGE_KEY)) return 'device';
    return null;
}

/** Basic shape check only; Google decides whether the key is valid. */
export function normalizeGeminiKey(input: string): string | null {
    const key = input.trim();
    if (key.length < 20 || key.length > 200 || /\s/.test(key)) return null;
    return key;
}

export function setGeminiKey(input: string, persistence: KeyPersistence): boolean {
    const key = normalizeGeminiKey(input);
    const s = stores();
    if (!key || !s) return false;
    // Keep exactly one copy.
    s.device.removeItem(STORAGE_KEY);
    s.session.removeItem(STORAGE_KEY);
    s[persistence].setItem(STORAGE_KEY, key);
    notify();
    return true;
}

export function clearGeminiKey(): void {
    const s = stores();
    if (!s) return;
    s.device.removeItem(STORAGE_KEY);
    s.session.removeItem(STORAGE_KEY);
    notify();
}

/** Shows only the last 4 characters. */
export function maskKey(key: string): string {
    return `${'•'.repeat(8)}${key.slice(-4)}`;
}

export class AiKeyMissingError extends Error {
    constructor() {
        super('No Gemini API key set. Add your own key in Settings to use AI features.');
        this.name = 'AiKeyMissingError';
    }
}

export function subscribeToKeyChanges(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === STORAGE_KEY) callback();
    };
    window.addEventListener(KEY_CHANGED_EVENT, callback);
    window.addEventListener('storage', onStorage);
    return () => {
        window.removeEventListener(KEY_CHANGED_EVENT, callback);
        window.removeEventListener('storage', onStorage);
    };
}
