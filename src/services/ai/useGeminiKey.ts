'use client';

import { useSyncExternalStore } from 'react';
import { getGeminiKey, getKeyPersistence, KeyPersistence, subscribeToKeyChanges } from './keyStore';

export interface GeminiKeyStatus {
    hasKey: boolean;
    persistence: KeyPersistence | null;
    /** Last 4 characters only, for display. */
    last4: string | null;
}

let cached: GeminiKeyStatus = { hasKey: false, persistence: null, last4: null };
const SERVER: GeminiKeyStatus = { hasKey: false, persistence: null, last4: null };

function snapshot(): GeminiKeyStatus {
    const key = getGeminiKey();
    const next: GeminiKeyStatus = {
        hasKey: Boolean(key),
        persistence: getKeyPersistence(),
        last4: key ? key.slice(-4) : null,
    };
    // useSyncExternalStore needs a stable object while nothing changed.
    if (next.hasKey !== cached.hasKey || next.persistence !== cached.persistence || next.last4 !== cached.last4) {
        cached = next;
    }
    return cached;
}

export function useGeminiKey(): GeminiKeyStatus {
    return useSyncExternalStore(subscribeToKeyChanges, snapshot, () => SERVER);
}
