'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { getPack, hasIndexedDb } from '@/db';
import type { Target } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';

const EMPTY_PACKS = new Map<string, ExamPack>();

/** Loads the pack of every target reactively so custom topics and custom exams update live. */
export function useTargetPacks(targets: readonly Target[] | undefined): Map<string, ExamPack> {
    const key = (targets ?? []).map(t => t.examId).join('|');
    const packs = useLiveQuery(
        async () => {
            if (!hasIndexedDb() || !key) return new Map<string, ExamPack>();
            const ids = key.split('|');
            const list = await Promise.all(ids.map(id => getPack(id).catch(() => null)));
            const next = new Map<string, ExamPack>();
            for (const p of list) if (p) next.set(p.id, p);
            return next;
        },
        [key],
    );
    return packs ?? EMPTY_PACKS;
}
