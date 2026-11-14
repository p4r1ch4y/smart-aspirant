import { createCustomExam, getSetting, listTargets, setSetting } from './repo';
import { parseLocalDateKey } from '@/utils/date';

const FLAG = 'migration.legacyExamTarget';
const LEGACY_KEY = 'gemini_adaptive_planner_v1';

function readLegacyTarget(): { name: string; date: string } | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const t = (JSON.parse(raw) as { examTarget?: { name?: unknown; date?: unknown } } | null)?.examTarget;
    if (!t || typeof t.name !== 'string' || typeof t.date !== 'string') return null;
    const name = t.name.trim();
    if (!name || !parseLocalDateKey(t.date)) return null;
    return { name, date: t.date };
}

/** One-time import of the legacy exam target. Never throws; never deletes the legacy blob. */
export async function runLegacyMigration(): Promise<void> {
    try {
        if (await getSetting<boolean>(FLAG, false)) return;
        if ((await listTargets()).length === 0) {
            const legacy = readLegacyTarget();
            if (legacy) await createCustomExam(legacy);
        }
        await setSetting(FLAG, true);
    } catch (e) {
        console.error('Legacy migration failed', e);
    }
}
