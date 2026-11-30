import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDb } from '@/db/db';
import {
    addCustomTopicToExam, addTarget, createCustomExam, deleteSession, exportLocalDbBackup,
    getActiveTargetId, getPack, getSetting, importLocalDbBackup, listSessions, listTargets,
    listTopicProgress, logSession, markTopicReviewed, removeCustomTopicFromExam, removeTarget,
    reorderTargets, saveCustomPack, setActiveTargetId, setSetting, setTopicConfidence, setTopicStatus,
    updateTarget,
} from '@/db/repo';
import { computeStreak } from '@/db/hooks';
import { runLegacyMigration } from '@/db/migrateLegacy';

async function resetDb() {
    const db = getDb()!;
    await Promise.all(db.tables.map(t => t.clear()));
}

beforeEach(async () => {
    vi.unstubAllGlobals();
    await resetDb();
});

describe('targets', () => {
    it('adds, dedupes and assigns increasing priority', async () => {
        const a = await addTarget({ examId: 'a' });
        const again = await addTarget({ examId: 'a' });
        const b = await addTarget({ examId: 'b' });
        expect(again.id).toBe(a.id);
        expect(b.priority).toBe(a.priority + 1);
        expect((await listTargets()).map(t => t.examId)).toEqual(['a', 'b']);
    });

    it('reorders', async () => {
        const a = await addTarget({ examId: 'a' });
        const b = await addTarget({ examId: 'b' });
        const c = await addTarget({ examId: 'c' });
        await reorderTargets([c.id, a.id]);
        expect((await listTargets()).map(t => t.id)).toEqual([c.id, a.id, b.id]);
    });

    it('soft-deletes and hides from reads; re-adding creates a new target', async () => {
        const a = await addTarget({ examId: 'a' });
        await removeTarget(a.id);
        expect(await listTargets()).toEqual([]);
        const raw = await getDb()!.targets.get(a.id);
        expect(raw?.deletedAt).not.toBeNull();
        const again = await addTarget({ examId: 'a' });
        expect(again.id).not.toBe(a.id);
    });

    it('validates input and stamps updatedAt on update', async () => {
        const a = await addTarget({ examId: 'a' });
        await expect(updateTarget(a.id, { dateOverride: '2026-02-31' })).rejects.toThrow(/date/i);
        await expect(updateTarget(a.id, { weeklyHours: 113 })).rejects.toThrow(/hours/i);
        await expect(addTarget({ examId: 'z', weeklyHours: -1 })).rejects.toThrow();
        const u = await updateTarget(a.id, { dateOverride: '2027-01-10', weeklyHours: 20 });
        expect(u.dateOverride).toBe('2027-01-10');
        expect(u.updatedAt).toBeGreaterThanOrEqual(a.updatedAt);
    });

    it('active target falls back to first when stored one is missing or deleted', async () => {
        expect(await getActiveTargetId()).toBeNull();
        const a = await addTarget({ examId: 'a' });
        const b = await addTarget({ examId: 'b' });
        expect(await getActiveTargetId()).toBe(a.id);
        await setActiveTargetId(b.id);
        expect(await getActiveTargetId()).toBe(b.id);
        await removeTarget(b.id);
        expect(await getActiveTargetId()).toBe(a.id);
        await expect(setActiveTargetId(b.id)).rejects.toThrow();
    });
});

describe('settings', () => {
    it('returns fallback then stored value', async () => {
        expect(await getSetting('x', 5)).toBe(5);
        await setSetting('x', 7);
        expect(await getSetting('x', 5)).toBe(7);
    });
});

describe('topic progress', () => {
    it('upserts status and confidence on one row', async () => {
        await setTopicStatus('e', 't1', 'in-progress');
        await setTopicStatus('e', 't1', 'done');
        await setTopicConfidence('e', 't1', 4);
        const rows = await listTopicProgress('e');
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ id: 'e:t1', status: 'done', confidence: 4 });
        await expect(setTopicConfidence('e', 't1', 6 as never)).rejects.toThrow();
        await setTopicConfidence('e', 't1', null);
        expect((await listTopicProgress('e'))[0].confidence).toBeNull();
    });
});

describe('sessions', () => {
    it('validates minutes', async () => {
        await expect(logSession({ minutes: 0, source: 'manual' })).rejects.toThrow();
        await expect(logSession({ minutes: 721, source: 'manual' })).rejects.toThrow();
        await expect(logSession({ minutes: 1.5, source: 'manual' })).rejects.toThrow();
        await expect(logSession({ minutes: 30, source: 'manual' })).resolves.toBeTruthy();
    });

    it('computes the IST dateKey near midnight', async () => {
        const early = new Date(2026, 10, 15, 0, 30).getTime(); // 00:30 IST = previous day in UTC
        const late = new Date(2026, 10, 15, 23, 45).getTime();
        const s1 = await logSession({ minutes: 10, source: 'timer', startedAt: early });
        const s2 = await logSession({ minutes: 10, source: 'timer', startedAt: late });
        expect(s1.dateKey).toBe('2026-11-15');
        expect(s2.dateKey).toBe('2026-11-15');
    });

    it('lists by range and hides deleted', async () => {
        const d = (day: number) => new Date(2026, 10, day, 12).getTime();
        const a = await logSession({ minutes: 10, source: 'manual', startedAt: d(10) });
        await logSession({ minutes: 20, source: 'manual', startedAt: d(12) });
        await logSession({ minutes: 30, source: 'manual', startedAt: d(20) });
        expect(await listSessions({ fromKey: '2026-11-10', toKey: '2026-11-12' })).toHaveLength(2);
        await deleteSession(a.id);
        expect(await listSessions({ fromKey: '2026-11-10', toKey: '2026-11-12' })).toHaveLength(1);
    });
});

describe('streak', () => {
    const days = (...k: string[]) => new Set(k);
    it('counts back from today', () => {
        expect(computeStreak(days('2026-11-15', '2026-11-14', '2026-11-13'), '2026-11-15')).toBe(3);
    });
    it('counts from yesterday when today is empty', () => {
        expect(computeStreak(days('2026-11-14', '2026-11-13'), '2026-11-15')).toBe(2);
    });
    it('breaks on a gap and is 0 with nothing recent', () => {
        expect(computeStreak(days('2026-11-15', '2026-11-13'), '2026-11-15')).toBe(1);
        expect(computeStreak(days('2026-11-10'), '2026-11-15')).toBe(0);
        expect(computeStreak(days(), '2026-11-15')).toBe(0);
    });
    it('crosses month boundaries', () => {
        expect(computeStreak(days('2026-12-01', '2026-11-30'), '2026-12-01')).toBe(2);
    });
});

describe('packs', () => {
    it('createCustomExam builds a valid custom pack and target', async () => {
        const { pack, target } = await createCustomExam({ name: 'My State Exam', date: '2027-03-01' });
        expect(pack.id.startsWith('custom-')).toBe(true);
        expect(pack).toMatchObject({ family: 'custom', origin: 'custom', lastVerified: null, sources: [] });
        expect(pack.stages).toEqual([{ id: 'exam', name: 'Exam', papers: [] }]);
        expect(target.examId).toBe(pack.id);
        expect(target.dateOverride).toBe('2027-03-01');
        expect(await getPack(pack.id)).toEqual(pack);
        await expect(createCustomExam({ name: '  ' })).rejects.toThrow();
        await expect(createCustomExam({ name: 'x', date: 'bad' })).rejects.toThrow();
    });

    it('rejects curated or invalid packs', async () => {
        const { pack } = await createCustomExam({ name: 'Y' });
        await expect(saveCustomPack({ ...pack, origin: 'curated' })).rejects.toThrow(/custom or researched/);
        await expect(saveCustomPack({ ...pack, id: 'BAD ID' })).rejects.toThrow(/Invalid exam pack/);
        await expect(saveCustomPack({ ...pack, origin: 'researched' })).resolves.toBeTruthy();
    });

    it('returns null for unknown ids', async () => {
        expect(await getPack('nope')).toBeNull();
    });
});

describe('legacy migration', () => {
    function stubLegacy(blob: unknown) {
        const store: Record<string, string> = { gemini_adaptive_planner_v1: JSON.stringify(blob) };
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store[k] ?? null,
            setItem: (k: string, v: string) => { store[k] = v; },
            removeItem: (k: string) => { delete store[k]; },
        });
        return store;
    }

    it('imports once and keeps the legacy blob', async () => {
        const store = stubLegacy({ examTarget: { name: 'Old Exam', date: '2027-05-05' } });
        await runLegacyMigration();
        let targets = await listTargets();
        expect(targets).toHaveLength(1);
        expect(targets[0].dateOverride).toBe('2027-05-05');
        expect(store.gemini_adaptive_planner_v1).toBeTruthy();
        await removeTarget(targets[0].id);
        await runLegacyMigration();
        targets = await listTargets();
        expect(targets).toHaveLength(0);
        expect(await getSetting('migration.legacyExamTarget', false)).toBe(true);
    });

    it('skips when targets exist or blob is invalid, and never throws', async () => {
        stubLegacy({ examTarget: { name: 'Old', date: 'nope' } });
        await expect(runLegacyMigration()).resolves.toBeUndefined();
        expect(await listTargets()).toHaveLength(0);

        await resetDb();
        await addTarget({ examId: 'a' });
        stubLegacy({ examTarget: { name: 'Old', date: '2027-05-05' } });
        await runLegacyMigration();
        expect(await listTargets()).toHaveLength(1);
    });
});

describe('spaced repetition, custom topics, and backup', () => {
    it('schedules and advances spaced repetition review dates', async () => {
        await setTopicStatus('e', 't1', 'done');
        let [row] = await listTopicProgress('e');
        expect(row.reviewOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        await markTopicReviewed('e', 't1', '2026-12-01', 5);
        [row] = await listTopicProgress('e');
        expect(row.reviewOn).toBe('2026-12-15');
        await setTopicStatus('e', 't1', 'not-started');
        [row] = await listTopicProgress('e');
        expect(row.reviewOn).toBeNull();
    });

    it('adds and removes custom topics on custom packs', async () => {
        const { pack } = await createCustomExam({ name: 'RAS Prelims' });
        const added = await addCustomTopicToExam({
            examId: pack.id,
            subjectName: 'Rajasthan History',
            topicName: 'Mewar & Marwar',
            subtopics: ['Rana Kumbha', 'Rana Pratap'],
        });
        const merged = await getPack(pack.id);
        expect(merged?.stages[0].papers[0].subjects[0].topics.map(t => t.name)).toContain('Mewar & Marwar');
        await removeCustomTopicFromExam(pack.id, added.topic.id);
        const after = await getPack(pack.id);
        expect(after?.stages[0].papers).toEqual([]);
    });

    it('exports and restores a full IndexedDB backup', async () => {
        await addTarget({ examId: 'upsc-cse' });
        await logSession({ minutes: 40, source: 'timer', label: 'Polity' });
        const backup = await exportLocalDbBackup();
        await resetDb();
        expect(await listTargets()).toHaveLength(0);
        await importLocalDbBackup(backup);
        expect(await listTargets()).toHaveLength(1);
    });
});
