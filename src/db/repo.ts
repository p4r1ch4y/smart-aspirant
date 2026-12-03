import { ExamPackSchema, type ExamPack } from '@/domain/exam/schema';
import { isCatalogId, loadBuiltInPack } from '@/data/exams/catalog';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import { requireDb, type StoredPack } from './db';
import type { StudySession, Target, TipProgress, TopicProgress, TopicStatus } from './types';

const newId = () => crypto.randomUUID();
const ACTIVE_KEY = 'activeTargetId';

// ---------- Settings ----------

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
    const rec = await requireDb().settings.get(key);
    if (!rec || rec.deletedAt !== null) return fallback;
    return rec.value as T;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
    if (!key) throw new Error('Setting key is required.');
    await requireDb().settings.put({ key, value, updatedAt: Date.now(), deletedAt: null });
}

// ---------- Targets ----------

export async function listTargets(): Promise<Target[]> {
    const rows = await requireDb().targets.filter(t => t.deletedAt === null).toArray();
    return rows.sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
}

export interface AddTargetInput {
    examId: string;
    cycleYear?: number | null;
    stageFocus?: string | null;
    dateOverride?: string | null;
    weeklyHours?: number | null;
}

function checkDate(value: string | null | undefined): void {
    if (value != null && !parseLocalDateKey(value)) throw new Error('Exam date must be a valid date (YYYY-MM-DD).');
}
function checkHours(value: number | null | undefined): void {
    if (value != null && (!Number.isFinite(value) || value < 0 || value > 112)) {
        throw new Error('Weekly hours must be between 0 and 112.');
    }
}

export async function addTarget(input: AddTargetInput): Promise<Target> {
    const db = requireDb();
    if (!input.examId?.trim()) throw new Error('Pick an exam first.');
    checkDate(input.dateOverride);
    checkHours(input.weeklyHours);
    return db.transaction('rw', db.targets, async () => {
        const all = await db.targets.filter(t => t.deletedAt === null).toArray();
        const existing = all.find(t => t.examId === input.examId);
        if (existing) return existing;
        const now = Date.now();
        const target: Target = {
            id: newId(),
            examId: input.examId,
            cycleYear: input.cycleYear ?? null,
            stageFocus: input.stageFocus ?? null,
            dateOverride: input.dateOverride ?? null,
            priority: all.reduce((m, t) => Math.max(m, t.priority), -1) + 1,
            weeklyHours: input.weeklyHours ?? null,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
        };
        await db.targets.add(target);
        return target;
    });
}

export type TargetPatch = Partial<Pick<Target, 'cycleYear' | 'stageFocus' | 'dateOverride' | 'weeklyHours'>>;

export async function updateTarget(id: string, patch: TargetPatch): Promise<Target> {
    const db = requireDb();
    checkDate(patch.dateOverride);
    checkHours(patch.weeklyHours);
    return db.transaction('rw', db.targets, async () => {
        const cur = await db.targets.get(id);
        if (!cur || cur.deletedAt !== null) throw new Error('That exam target no longer exists.');
        const next: Target = { ...cur, updatedAt: Date.now() };
        if ('cycleYear' in patch) next.cycleYear = patch.cycleYear ?? null;
        if ('stageFocus' in patch) next.stageFocus = patch.stageFocus ?? null;
        if ('dateOverride' in patch) next.dateOverride = patch.dateOverride ?? null;
        if ('weeklyHours' in patch) next.weeklyHours = patch.weeklyHours ?? null;
        await db.targets.put(next);
        return next;
    });
}

export async function removeTarget(id: string): Promise<void> {
    const db = requireDb();
    const now = Date.now();
    await db.targets.update(id, { deletedAt: now, updatedAt: now });
}

export async function reorderTargets(orderedIds: string[]): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.targets, async () => {
        const now = Date.now();
        let priority = 0;
        const seen = new Set<string>();
        for (const id of orderedIds) {
            if (seen.has(id)) continue;
            seen.add(id);
            const t = await db.targets.get(id);
            if (!t || t.deletedAt !== null) continue;
            await db.targets.update(id, { priority: priority++, updatedAt: now });
        }
        // Active targets not named keep their relative order after the listed ones.
        const rest = (await db.targets.filter(t => t.deletedAt === null && !seen.has(t.id)).toArray())
            .sort((a, b) => a.priority - b.priority || a.createdAt - b.createdAt);
        for (const t of rest) await db.targets.update(t.id, { priority: priority++, updatedAt: now });
    });
}

export async function getActiveTargetId(): Promise<string | null> {
    const targets = await listTargets();
    const stored = await getSetting<string | null>(ACTIVE_KEY, null);
    if (stored && targets.some(t => t.id === stored)) return stored;
    return targets[0]?.id ?? null;
}

export async function setActiveTargetId(id: string): Promise<void> {
    const t = await requireDb().targets.get(id);
    if (!t || t.deletedAt !== null) throw new Error('That exam target no longer exists.');
    await setSetting(ACTIVE_KEY, id);
}

// ---------- Topic progress ----------

const STATUSES: readonly TopicStatus[] = ['not-started', 'in-progress', 'done'];

async function upsertProgress(examId: string, topicId: string, change: Partial<Pick<TopicProgress, 'status' | 'confidence'>>) {
    if (!examId || !topicId) throw new Error('Exam and topic are required.');
    const db = requireDb();
    const id = `${examId}:${topicId}`;
    await db.transaction('rw', db.topicProgress, async () => {
        const cur = await db.topicProgress.get(id);
        const base: TopicProgress = cur ?? {
            id, examId, topicId, status: 'not-started', confidence: null, reviewOn: null, updatedAt: 0, deletedAt: null,
        };
        await db.topicProgress.put({ ...base, ...change, deletedAt: null, updatedAt: Date.now() });
    });
}

export async function setTopicStatus(examId: string, topicId: string, status: TopicStatus): Promise<void> {
    if (!STATUSES.includes(status)) throw new Error('Unknown topic status.');
    await upsertProgress(examId, topicId, { status });
}

export async function setTopicConfidence(examId: string, topicId: string, confidence: 1 | 2 | 3 | 4 | 5 | null): Promise<void> {
    if (confidence !== null && ![1, 2, 3, 4, 5].includes(confidence)) throw new Error('Confidence must be 1 to 5.');
    await upsertProgress(examId, topicId, { confidence });
}

export async function listTopicProgress(examId: string): Promise<TopicProgress[]> {
    return requireDb().topicProgress.where('examId').equals(examId).filter(p => p.deletedAt === null).toArray();
}

// ---------- Study technique progress ----------

export type TipProgressPatch = Partial<Pick<TipProgress, 'rating' | 'checkedSteps' | 'savedAt' | 'markedAsComplete'>>;

const TIP_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_STEPS = 50;

function checkTipPatch(patch: TipProgressPatch): void {
    const { rating, checkedSteps, savedAt } = patch;
    if (rating !== undefined && rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) {
        throw new Error('Rating must be a whole number from 1 to 5.');
    }
    if (checkedSteps !== undefined) {
        if (!Array.isArray(checkedSteps) || checkedSteps.length > MAX_STEPS
            || !checkedSteps.every(i => Number.isInteger(i) && i >= 0 && i < MAX_STEPS)) {
            throw new Error('Checklist steps must be step numbers.');
        }
    }
    if (savedAt !== undefined && savedAt !== null && !Number.isFinite(savedAt)) throw new Error('Invalid saved time.');
}

export async function getTipProgress(tipId: string): Promise<TipProgress | null> {
    const row = await requireDb().tipProgress.get(tipId);
    return row && row.deletedAt === null ? row : null;
}

export async function listTipProgress(): Promise<TipProgress[]> {
    return requireDb().tipProgress.filter(r => r.deletedAt === null).toArray();
}

/** Creates or updates the progress row for one technique. */
export async function updateTipProgress(tipId: string, patch: TipProgressPatch): Promise<TipProgress> {
    if (!TIP_ID.test(tipId)) throw new Error('Unknown technique.');
    checkTipPatch(patch);
    const db = requireDb();
    return db.transaction('rw', db.tipProgress, async () => {
        const cur = await db.tipProgress.get(tipId);
        const base: TipProgress = cur && cur.deletedAt === null ? cur : {
            id: tipId, tipId, rating: null, checkedSteps: [], savedAt: null, markedAsComplete: false, updatedAt: 0, deletedAt: null,
        };
        const next: TipProgress = { ...base, ...patch, updatedAt: Date.now(), deletedAt: null };
        if (patch.checkedSteps) next.checkedSteps = [...new Set(patch.checkedSteps)].sort((a, b) => a - b);
        await db.tipProgress.put(next);
        return next;
    });
}

// ---------- Sessions ----------

export interface LogSessionInput {
    minutes: number;
    examId?: string | null;
    subjectId?: string | null;
    topicId?: string | null;
    label?: string;
    note?: string;
    source: StudySession['source'];
    startedAt?: number;
}

export async function logSession(input: LogSessionInput): Promise<StudySession> {
    const { minutes } = input;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720) {
        throw new Error('Minutes must be a whole number from 1 to 720.');
    }
    if (!['timer', 'manual', 'planner'].includes(input.source)) throw new Error('Unknown session source.');
    const startedAt = input.startedAt ?? Date.now();
    if (!Number.isFinite(startedAt)) throw new Error('Invalid start time.');
    const now = Date.now();
    const session: StudySession = {
        id: newId(),
        dateKey: toLocalDateKey(new Date(startedAt)),
        startedAt,
        minutes,
        examId: input.examId ?? null,
        subjectId: input.subjectId ?? null,
        topicId: input.topicId ?? null,
        label: input.label?.trim() ?? '',
        note: input.note?.trim() ?? '',
        source: input.source,
        updatedAt: now,
        deletedAt: null,
    };
    await requireDb().sessions.add(session);
    return session;
}

export async function deleteSession(id: string): Promise<void> {
    const now = Date.now();
    await requireDb().sessions.update(id, { deletedAt: now, updatedAt: now });
}

export async function listSessions(range: { fromKey: string; toKey: string }): Promise<StudySession[]> {
    const rows = await requireDb().sessions
        .where('dateKey').between(range.fromKey, range.toKey, true, true)
        .filter(s => s.deletedAt === null)
        .toArray();
    return rows.sort((a, b) => a.startedAt - b.startedAt);
}

// ---------- Packs ----------

export async function getPack(examId: string): Promise<ExamPack | null> {
    // loadBuiltInPack caches per id, so repeated calls cost nothing after the first.
    const builtIn = await loadBuiltInPack(examId).catch(() => null);
    if (builtIn) return builtIn;
    if (isCatalogId(examId)) return null;
    const stored = await requireDb().examPacks.get(examId);
    if (!stored || stored.deletedAt !== null) return null;
    const { updatedAt: _u, deletedAt: _d, ...pack } = stored;
    void _u;
    void _d;
    return pack;
}

export async function saveCustomPack(pack: unknown): Promise<ExamPack> {
    const parsed = ExamPackSchema.safeParse(pack);
    if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new Error(`Invalid exam pack: ${issue?.path.join('.') || 'pack'} ${issue?.message ?? ''}`.trim());
    }
    const valid = parsed.data;
    if (valid.origin !== 'custom' && valid.origin !== 'researched') {
        throw new Error('Only custom or researched packs can be saved.');
    }
    // Built-in ids always resolve to the curated pack, so a stored copy would never be read.
    if (isCatalogId(valid.id)) throw new Error('That id belongs to a built-in exam. Use a different id.');
    const row: StoredPack = { ...valid, updatedAt: Date.now(), deletedAt: null };
    await requireDb().examPacks.put(row);
    return valid;
}

export async function createCustomExam(input: { name: string; date?: string | null }): Promise<{ pack: ExamPack; target: Target }> {
    const name = input.name?.trim();
    if (!name) throw new Error('Give your exam a name.');
    checkDate(input.date);
    const pack = await saveCustomPack({
        schemaVersion: 1,
        id: `custom-${newId()}`,
        name,
        shortName: name.slice(0, 24),
        body: 'Custom',
        family: 'custom',
        officialSite: null,
        stages: [{ id: 'exam', name: 'Exam', papers: [] }],
        cycles: [],
        sources: [],
        lastVerified: null,
        origin: 'custom',
    });
    const target = await addTarget({ examId: pack.id, dateOverride: input.date ?? null });
    return { pack, target };
}
