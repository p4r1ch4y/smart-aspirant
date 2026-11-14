'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const noop = () => () => {};

/** False on the server and during hydration, true afterwards. Avoids time-dependent mismatches. */
export function useMounted(): boolean {
    return useSyncExternalStore(noop, () => true, () => false);
}

/** Current Date, refreshed every minute. Only call after mount. */
export function useNow(): Date {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 60_000);
        return () => clearInterval(t);
    }, []);
    return now;
}

/** 1 column below 640px, 2 from 640px, 3 from 1280px. */
export function useColumnCount(): 1 | 2 | 3 {
    const subscribe = (cb: () => void) => {
        const a = window.matchMedia('(min-width: 640px)');
        const b = window.matchMedia('(min-width: 1280px)');
        a.addEventListener('change', cb);
        b.addEventListener('change', cb);
        return () => {
            a.removeEventListener('change', cb);
            b.removeEventListener('change', cb);
        };
    };
    const get = (): 1 | 2 | 3 =>
        window.matchMedia('(min-width: 1280px)').matches ? 3 : window.matchMedia('(min-width: 640px)').matches ? 2 : 1;
    return useSyncExternalStore(subscribe, get, () => 1);
}
