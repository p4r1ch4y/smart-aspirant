'use client';

import { useCallback } from 'react';
import { setSetting, useSetting } from '@/db';
import { MAX_PINNED, togglePinned } from '@/data/resources';

export const PINNED_SETTING = 'resources.pinned';
const NONE: string[] = [];

export interface PinnedApi {
    pinned: readonly string[];
    isPinned: (id: string) => boolean;
    /** Returns false when the pin was refused because the limit is reached. */
    toggle: (id: string) => boolean;
}

export function usePinnedResources(): PinnedApi {
    const stored = useSetting<string[]>(PINNED_SETTING, NONE);
    const pinned = Array.isArray(stored) ? stored : NONE;

    const toggle = useCallback(
        (id: string) => {
            const next = togglePinned(pinned, id, MAX_PINNED);
            if (next.length === pinned.length && !pinned.includes(id)) return false;
            void setSetting(PINNED_SETTING, next);
            return true;
        },
        [pinned],
    );
    const isPinned = useCallback((id: string) => pinned.includes(id), [pinned]);
    return { pinned, isPinned, toggle };
}
