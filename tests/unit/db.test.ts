import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Dexie from 'dexie';
import { AspirantDB, getDb } from '@/db/db';
import {
    addTarget, createCustomExam, deleteSession, getActiveTargetId, getPack, getSetting, listSessions,
    listTargets, listTopicProgress, logSession, removeTarget, reorderTargets, saveCustomPack,
    setActiveTargetId, setSetting, setTopicConfidence, setTopicStatus, updateTarget,
    getTipProgress, listTipProgress, updateTipProgress,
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

    it('never saves a custom pack under a built-in id, and planned ids resolve to null', async () => {
        const { pack } = await createCustomExam({ name: 'Z' });
        await expect(saveCustomPack({ ...pack, id: 'upsc-cse' })).rejects.toThrow(/built-in/);
        expect(await getPack('rrb-ntpc')).toBeNull();
        expect((await getPack('upsc-cse'))?.id).toBe('upsc-cse');
    });
});

describe('tip progress', () => {
    it('creates, merges and normalises a row per technique', async () => {
        expect(await getTipProgress('feynman')).toBeNull();
        await updateTipProgress('feynman', { rating: 4 });
        const row = await updateTipProgress('feynman', { checkedSteps: [3, 1, 3] });
        expect(row).toMatchObject({ id: 'feynman', tipId: 'feynman', rating: 4, checkedSteps: [1, 3], savedAt: null, markedAsComplete: false });
        await updateTipProgress('feynman', { rating: null, markedAsComplete: true });
        expect(await getTipProgress('feynman')).toMatchObject({ rating: null, markedAsComplete: true, checkedSteps: [1, 3] });
        expect((await listTipProgress()).map(r => r.tipId)).toEqual(['feynman']);
    });

    it('rejects bad input', async () => {
        await expect(updateTipProgress('Bad Id', { rating: 3 })).rejects.toThrow();
        await expect(updateTipProgress('x', { rating: 6 })).rejects.toThrow();
        await expect(updateTipProgress('x', { rating: 2.5 })).rejects.toThrow();
        await expect(updateTipProgress('x', { checkedSteps: [-1] })).rejects.toThrow();
        await expect(updateTipProgress('x', { checkedSteps: Array.from({ length: 51 }, (_, i) => i) })).rejects.toThrow();
    });

    it('adds the table when a browser already has the version 1 database', async () => {
        const name = 'upgrade-check';
        const v1 = new Dexie(name);
        v1.version(1).stores({
            targets: 'id, examId, priority, deletedAt',
            topicProgress: 'id, examId, topicId, status, reviewOn, deletedAt',
            sessions: 'id, dateKey, examId, startedAt, deletedAt',
            examPacks: 'id, family, origin',
            settings: 'key',
        });
        await v1.open();
        await v1.table('settings').put({ key: 'k', value: 1, updatedAt: 1, deletedAt: null });
        v1.close();

        const db = new AspirantDB(name);
        await db.tipProgress.put({
            id: 'a', tipId: 'a', rating: null, checkedSteps: [], savedAt: null, markedAsComplete: false, updatedAt: 1, deletedAt: null,
        });
        expect(await db.tipProgress.count()).toBe(1);
        expect((await db.settings.get('k'))?.value).toBe(1);
        db.close();
        await Dexie.delete(name);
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
