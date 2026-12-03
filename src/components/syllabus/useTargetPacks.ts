'use client';

import { useEffect, useState } from 'react';
import { getPack } from '@/db';
import type { Target } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';

export interface TargetPackState {
    packs: Map<string, ExamPack>;
    /** Exam ids whose pack finished loading and does not exist (planned or removed). */
    missing: ReadonlySet<string>;
}

const EMPTY: TargetPackState = { packs: new Map(), missing: new Set() };

/** Loads the pack of every target, and reports which ones have no pack. */
export function useTargetPackState(targets: readonly Target[] | undefined): TargetPackState {
    const key = (targets ?? []).map(t => t.examId).join('|');
    const [state, setState] = useState<TargetPackState>(EMPTY);

    useEffect(() => {
        let cancelled = false;
        const ids = key ? key.split('|') : [];
        void Promise.all(ids.map(id => getPack(id).catch(() => null))).then(list => {
            if (cancelled) return;
            const packs = new Map<string, ExamPack>();
            const missing = new Set<string>();
            list.forEach((p, i) => (p ? packs.set(ids[i], p) : missing.add(ids[i])));
            setState({ packs, missing });
        });
        return () => {
            cancelled = true;
        };
    }, [key]);

    return state;
}

/** Loads the pack of every target; entries appear as they resolve. */
export function useTargetPacks(targets: readonly Target[] | undefined): Map<string, ExamPack> {
    return useTargetPackState(targets).packs;
}
