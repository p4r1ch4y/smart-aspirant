'use client';

import { useEffect, useState } from 'react';
import { CATALOG, loadBuiltInPack } from '@/data/exams/catalog';
import type { ExamPack } from '@/domain/exam/schema';

export type CatalogPackState =
    | { status: 'ready'; pack: ExamPack }
    | { status: 'missing' };

/** Loads every catalog pack once. Undefined while loading; "missing" when the pack file fails to load. */
export function useCatalogPacks(): Record<string, CatalogPackState> | undefined {
    const [state, setState] = useState<Record<string, CatalogPackState>>();
    useEffect(() => {
        let cancelled = false;
        Promise.all(
            CATALOG.map(async (entry): Promise<[string, CatalogPackState]> => {
                const pack = await loadBuiltInPack(entry.id).catch(() => null);
                return [entry.id, pack ? { status: 'ready', pack } : { status: 'missing' }];
            }),
        ).then(rows => {
            if (!cancelled) setState(Object.fromEntries(rows));
        });
        return () => {
            cancelled = true;
        };
    }, []);
    return state;
}
