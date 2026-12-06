/** Known external links: the curated resource list plus the free hand-off tools. */
import { GEMINI_URL, NOTEBOOKLM_URL } from '@/components/handoff/prompt';
import { getResources, MAX_PINNED, togglePinned } from '@/data/resources';
import { getSetting, setSetting } from '@/db/repo';
import { PINNED_SETTING } from '@/components/quicklinks/usePinnedResources';

let byId: Map<string, string> | null = null;
let urls: Set<string> | null = null;

function index() {
    if (!byId || !urls) {
        byId = new Map(getResources().map((r) => [r.id, r.url]));
        urls = new Set([...byId.values(), GEMINI_URL, NOTEBOOKLM_URL]);
        for (const u of [...urls]) {
            try {
                urls.add(new URL(u).href);
            } catch {
                // catalog URLs are validated at load; ignore anything odd
            }
        }
    }
    return { byId, urls };
}

export function resourceUrl(id: string): string | null {
    return index().byId.get(id) ?? null;
}

export function isKnownUrl(url: string): boolean {
    return index().urls.has(url);
}

/** Opens an https link in a new tab without giving it window.opener. */
export function openExternal(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
}

/** Toggles a pin in Dexie. Returns false when the pin limit refused it. */
export async function togglePinSetting(id: string): Promise<boolean> {
    const stored = await getSetting<string[]>(PINNED_SETTING, []);
    const pinned = Array.isArray(stored) ? stored : [];
    const next = togglePinned(pinned, id, MAX_PINNED);
    if (next.length === pinned.length && !pinned.includes(id)) return false;
    await setSetting(PINNED_SETTING, next);
    return true;
}
