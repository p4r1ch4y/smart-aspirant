'use client';

import { useEffect, useState } from 'react';
import { getPack } from '@/db';
import type { Target } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';

/** Loads the pack of every target; entries appear as they resolve. */
export function useTargetPacks(targets: readonly Target[] | undefined): Map<string, ExamPack> {
    const key = (targets ?? []).map(t => t.examId).join('|');
    const [packs, setPacks] = useState<Map<string, ExamPack>>(() => new Map());

    useEffect(() => {
        let cancelled = false;
        const ids = key ? key.split('|') : [];
        void Promise.all(ids.map(id => getPack(id).catch(() => null))).then(list => {
            if (cancelled) return;
            const next = new Map<string, ExamPack>();
            for (const p of list) if (p) next.set(p.id, p);
            setPacks(next);
        });
        return () => {
            cancelled = true;
        };
    }, [key]);

    return packs;
}
