'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { getPack, hasIndexedDb } from '@/db';
import type { Target } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';

export interface TargetPackState {
    packs: Map<string, ExamPack>;
    /** Exam ids whose pack finished loading and does not exist (planned or removed). */
    missing: ReadonlySet<string>;
}

const EMPTY: TargetPackState = { packs: new Map(), missing: new Set() };

/**
 * Loads the pack of every target reactively, so custom topics and custom exams update live,
 * and reports which targets have no pack. Ids still loading are in neither set.
 */
export function useTargetPackState(targets: readonly Target[] | undefined): TargetPackState {
    const key = (targets ?? []).map(t => t.examId).join('|');
    const state = useLiveQuery(
        async (): Promise<TargetPackState> => {
            if (!hasIndexedDb() || !key) return EMPTY;
            const ids = key.split('|');
            const list = await Promise.all(ids.map(id => getPack(id).catch(() => null)));
            const packs = new Map<string, ExamPack>();
            const missing = new Set<string>();
            list.forEach((p, i) => (p ? packs.set(ids[i], p) : missing.add(ids[i])));
            return { packs, missing };
        },
        [key],
    );
    return state ?? EMPTY;
}

/** Loads the pack of every target; entries appear as they resolve. */
export function useTargetPacks(targets: readonly Target[] | undefined): Map<string, ExamPack> {
    return useTargetPackState(targets).packs;
}
