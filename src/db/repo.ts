import { ExamPackSchema, type ExamPack, type Topic } from '@/domain/exam/schema';
import { nextReviewDate } from '@/domain/exam/revision';
import { isCatalogId, loadBuiltInPack } from '@/data/exams/catalog';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';
import { requireDb, type StoredPack } from './db';
import type {
    CourseAttendance, CourseRecord, Habit, PlannerDay, PlannerTask, SettingRecord, StudySession, Target, TipProgress, TopicProgress, TopicStatus,
} from './types';
import { newId as uuid } from '@/utils/id';

const newId = () => uuid();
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

async function upsertProgress(
    examId: string,
    topicId: string,
    change: (cur: TopicProgress) => Partial<Pick<TopicProgress, 'status' | 'confidence' | 'reviewOn'>>,
) {
    if (!examId || !topicId) throw new Error('Exam and topic are required.');
    const db = requireDb();
    const id = `${examId}:${topicId}`;
    await db.transaction('rw', db.topicProgress, async () => {
        const cur = await db.topicProgress.get(id);
        const base: TopicProgress = cur ?? {
            id, examId, topicId, status: 'not-started', confidence: null, reviewOn: null, updatedAt: 0, deletedAt: null,
        };
        const patch = change(base);
        await db.topicProgress.put({ ...base, ...patch, deletedAt: null, updatedAt: Date.now() });
    });
}

export async function setTopicStatus(examId: string, topicId: string, status: TopicStatus): Promise<void> {
    if (!STATUSES.includes(status)) throw new Error('Unknown topic status.');
    const today = toLocalDateKey();
    await upsertProgress(examId, topicId, base => ({
        status,
        reviewOn:
            status === 'done'
                ? (base.reviewOn ?? nextReviewDate(today, base.confidence))
                : status === 'not-started'
                  ? null
                  : base.reviewOn,
    }));
}

export async function setTopicConfidence(examId: string, topicId: string, confidence: 1 | 2 | 3 | 4 | 5 | null): Promise<void> {
    if (confidence !== null && ![1, 2, 3, 4, 5].includes(confidence)) throw new Error('Confidence must be 1 to 5.');
    const today = toLocalDateKey();
    await upsertProgress(examId, topicId, base => ({
        confidence,
        reviewOn: base.status === 'done' ? nextReviewDate(today, confidence) : base.reviewOn,
    }));
}

export async function setTopicReview(examId: string, topicId: string, reviewOn: string | null): Promise<void> {
    checkDate(reviewOn);
    await upsertProgress(examId, topicId, () => ({ reviewOn }));
}

export async function markTopicReviewed(
    examId: string,
    topicId: string,
    todayKey = toLocalDateKey(),
    confidence?: 1 | 2 | 3 | 4 | 5 | null,
): Promise<void> {
    await upsertProgress(examId, topicId, base => {
        const nextConf = confidence !== undefined ? confidence : base.confidence;
        return {
            status: 'done',
            confidence: nextConf,
            reviewOn: nextReviewDate(todayKey, nextConf),
        };
    });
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

// ---------- Packs & custom topics ----------

export interface CustomTopicEntry {
    id: string;
    stageId: string;
    paperId: string;
    subjectId: string;
    subjectName: string;
    topic: Topic;
}

const CUSTOM_TOPICS_PREFIX = 'customTopics.';

function slugifyId(text: string): string {
    const cleaned = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return cleaned || 'item';
}

export async function listCustomTopics(examId: string): Promise<CustomTopicEntry[]> {
    const rows = await getSetting<CustomTopicEntry[]>(`${CUSTOM_TOPICS_PREFIX}${examId}`, []);
    return Array.isArray(rows) ? rows : [];
}

function mergeCustomTopics(pack: ExamPack, extras: readonly CustomTopicEntry[]): ExamPack {
    if (extras.length === 0) return pack;
    const stages = pack.stages.map(s => ({
        ...s,
        papers: s.papers.map(p => ({
            ...p,
            subjects: p.subjects.map(sub => ({ ...sub, topics: [...sub.topics] })),
        })),
    }));
    for (const entry of extras) {
        let stage = stages.find(s => s.id === entry.stageId) ?? stages[0];
        if (!stage) {
            stage = { id: entry.stageId || 'exam', name: 'Exam', papers: [] };
            stages.push(stage);
        }
        let paper = stage.papers.find(p => p.id === entry.paperId) ?? stage.papers[0];
        if (!paper) {
            paper = {
                id: entry.paperId || 'custom-paper',
                name: 'Syllabus',
                marks: null,
                durationMin: null,
                questions: null,
                negativeMarking: null,
                qualifying: false,
                mode: 'other',
                subjects: [],
            };
            stage.papers.push(paper);
        }
        let subject = paper.subjects.find(su => su.id === entry.subjectId || su.name.toLowerCase() === entry.subjectName.toLowerCase());
        if (!subject) {
            subject = { id: entry.subjectId, name: entry.subjectName, topics: [] };
            paper.subjects.push(subject);
        }
        if (!subject.topics.some(t => t.id === entry.topic.id)) {
            subject.topics.push(entry.topic);
        }
    }
    return { ...pack, stages };
}

export async function addCustomTopicToExam(input: {
    examId: string;
    stageId?: string | null;
    paperId?: string | null;
    subjectName: string;
    topicName: string;
    subtopics?: string[];
}): Promise<CustomTopicEntry> {
    const examId = input.examId.trim();
    const subjectName = input.subjectName.trim();
    const topicName = input.topicName.trim();
    if (!examId) throw new Error('Pick an exam first.');
    if (!subjectName) throw new Error('Enter a subject name.');
    if (!topicName) throw new Error('Enter a topic name.');
    const id = `custom-${newId()}`;
    const entry: CustomTopicEntry = {
        id,
        stageId: input.stageId?.trim() || 'exam',
        paperId: input.paperId?.trim() || 'custom-paper',
        subjectId: `custom-sub-${slugifyId(subjectName)}`,
        subjectName,
        topic: {
            id,
            name: topicName,
            tags: [],
            subtopics: (input.subtopics ?? []).map(s => s.trim()).filter(Boolean),
        },
    };
    const db = requireDb();
    await db.transaction('rw', db.settings, async () => {
        const existing = await listCustomTopics(examId);
        await setSetting(`${CUSTOM_TOPICS_PREFIX}${examId}`, [...existing, entry]);
    });
    return entry;
}

export async function removeCustomTopicFromExam(examId: string, topicId: string): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', db.settings, db.examPacks, async () => {
        const existing = await listCustomTopics(examId);
        const next = existing.filter(e => e.id !== topicId);
        if (next.length < existing.length) {
            await setSetting(`${CUSTOM_TOPICS_PREFIX}${examId}`, next);
            return;
        }
        const stored = await db.examPacks.get(examId);
        if (!topicId.startsWith('custom-') || !stored || stored.deletedAt !== null || stored.origin === 'curated') {
            throw new Error('This custom topic is no longer available.');
        }
        let removed = false;
        const stages = stored.stages.map(stage => ({
            ...stage,
            papers: stage.papers.map(paper => ({
                ...paper,
                subjects: paper.subjects.map(subject => {
                    const topics = subject.topics.filter(topic => topic.id !== topicId);
                    removed ||= topics.length !== subject.topics.length;
                    return { ...subject, topics };
                }),
            })),
        }));
        if (!removed) throw new Error('This custom topic is no longer available.');
        await saveCustomPack({ ...stored, stages, lastVerified: null });
    });
}

function unpack({ updatedAt, deletedAt, ...pack }: StoredPack): ExamPack {
    void updatedAt;
    void deletedAt;
    return pack;
}

export async function getPack(examId: string): Promise<ExamPack | null> {
    // loadBuiltInPack caches per id, so repeated calls cost nothing after the first.
    let base: ExamPack | null = await loadBuiltInPack(examId).catch(() => null);
    if (!base) {
        if (isCatalogId(examId)) return null;
        const stored = await requireDb().examPacks.get(examId);
        if (!stored || stored.deletedAt !== null) return null;
        base = unpack(stored);
    }
    // User-added topics live in settings and are layered over built-in and custom packs alike.
    const extras = await listCustomTopics(examId).catch(() => []);
    return mergeCustomTopics(base, extras);
}

// ---------- Full local backup & restore ----------

export interface LocalDbBackup {
    version: 1;
    exportedAt: number;
    targets: Target[];
    topicProgress: TopicProgress[];
    sessions: StudySession[];
    examPacks: StoredPack[];
    settings: SettingRecord[];
    /** Study technique progress. Optional so backups made before it existed still restore. */
    tipProgress?: TipProgress[];
    /** Planner tables. Optional so backups made before they existed still restore. */
    plannerTasks?: PlannerTask[];
    plannerDays?: PlannerDay[];
    habits?: Habit[];
    courses?: CourseRecord[];
    courseAttendance?: CourseAttendance[];
}

const ALL_TABLES = (db: ReturnType<typeof requireDb>) => [
    db.targets, db.topicProgress, db.sessions, db.examPacks, db.settings, db.tipProgress,
    db.plannerTasks, db.plannerDays, db.habits, db.courses, db.courseAttendance,
];

export async function exportLocalDbBackup(): Promise<LocalDbBackup> {
    const db = requireDb();
    const [targets, topicProgress, sessions, examPacks, settings, tipProgress, plannerTasks, plannerDays, habits, courses, courseAttendance] = await Promise.all([
        db.targets.toArray(),
        db.topicProgress.toArray(),
        db.sessions.toArray(),
        db.examPacks.toArray(),
        db.settings.toArray(),
        db.tipProgress.toArray(),
        db.plannerTasks.toArray(),
        db.plannerDays.toArray(),
        db.habits.toArray(),
        db.courses.toArray(),
        db.courseAttendance.toArray(),
    ]);
    return {
        version: 1, exportedAt: Date.now(), targets, topicProgress, sessions, examPacks, settings, tipProgress,
        plannerTasks, plannerDays, habits, courses, courseAttendance,
    };
}

export async function importLocalDbBackup(backup: LocalDbBackup): Promise<void> {
    if (!backup || backup.version !== 1 || !Array.isArray(backup.targets) || !Array.isArray(backup.sessions)) {
        throw new Error('Invalid backup data.');
    }
    for (const optional of [backup.tipProgress, backup.plannerTasks, backup.plannerDays, backup.habits, backup.courses, backup.courseAttendance]) {
        if (optional !== undefined && !Array.isArray(optional)) throw new Error('Invalid backup data.');
    }
    // Rows must be keyed by a technique slug, the same rule updateTipProgress enforces.
    const tipRows = (backup.tipProgress ?? []).filter(r => r && typeof r.id === 'string' && TIP_ID.test(r.id) && r.tipId === r.id);
    const db = requireDb();
    await db.transaction('rw', ALL_TABLES(db), async () => {
        await Promise.all([
            db.targets.clear(),
            db.topicProgress.clear(),
            db.sessions.clear(),
            db.examPacks.clear(),
            db.settings.clear(),
            db.tipProgress.clear(),
            db.plannerTasks.clear(),
            db.plannerDays.clear(),
            db.habits.clear(),
            db.courses.clear(),
            db.courseAttendance.clear(),
        ]);
        if (tipRows.length) await db.tipProgress.bulkPut(tipRows);
        if (backup.targets.length) await db.targets.bulkPut(backup.targets);
        if (backup.topicProgress?.length) await db.topicProgress.bulkPut(backup.topicProgress);
        if (backup.sessions.length) await db.sessions.bulkPut(backup.sessions);
        if (backup.examPacks?.length) await db.examPacks.bulkPut(backup.examPacks);
        if (backup.settings?.length) await db.settings.bulkPut(backup.settings);
        if (backup.plannerTasks?.length) await db.plannerTasks.bulkPut(backup.plannerTasks);
        if (backup.plannerDays?.length) await db.plannerDays.bulkPut(backup.plannerDays);
        if (backup.habits?.length) await db.habits.bulkPut(backup.habits);
        if (backup.courses?.length) await db.courses.bulkPut(backup.courses);
        if (backup.courseAttendance?.length) await db.courseAttendance.bulkPut(backup.courseAttendance);
    });
}

export async function clearLocalDb(): Promise<void> {
    const db = requireDb();
    await db.transaction('rw', ALL_TABLES(db), async () => {
        await Promise.all([
            db.targets.clear(),
            db.topicProgress.clear(),
            db.sessions.clear(),
            db.examPacks.clear(),
            db.settings.clear(),
            db.tipProgress.clear(),
            db.plannerTasks.clear(),
            db.plannerDays.clear(),
            db.habits.clear(),
            db.courses.clear(),
            db.courseAttendance.clear(),
        ]);
    });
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

function requiredName(value: string, kind: string): string {
    const name = value.trim();
    if (!name) throw new Error(`Enter a name for every ${kind}.`);
    return name;
}

/** Saves the reviewed syllabus and optional date together. Stable topic ids keep progress attached. */
export async function saveExamEdits(
    original: ExamPack,
    draft: ExamPack,
    target: Pick<Target, 'id' | 'dateOverride'>,
    date: string | null,
): Promise<ExamPack> {
    checkDate(date);
    const officialSite = draft.officialSite?.trim() || null;
    if (officialSite && !/^https?:\/\//i.test(officialSite)) {
        throw new Error('Official website must start with https:// or http://.');
    }
    const edited = {
        ...draft,
        name: requiredName(draft.name, 'exam'),
        shortName: requiredName(draft.shortName, 'short exam label'),
        body: requiredName(draft.body, 'conducting body or field'),
        officialSite,
        stages: draft.stages.map(stage => ({
            ...stage,
            name: requiredName(stage.name, 'stage'),
            shortName: stage.shortName?.trim() || undefined,
            papers: stage.papers.map(paper => ({
                ...paper,
                name: requiredName(paper.name, 'paper'),
                negativeMarking: paper.negativeMarking?.trim() || null,
                subjects: paper.subjects.map(subject => ({
                    ...subject,
                    name: requiredName(subject.name, 'subject'),
                    topics: subject.topics.map(topic => ({
                        ...topic,
                        name: requiredName(topic.name, 'topic'),
                        subtopics: topic.subtopics.map(value => value.trim()).filter(Boolean),
                    })),
                })),
            })),
        })),
    };
    const db = requireDb();
    return db.transaction('rw', db.examPacks, db.settings, db.targets, async () => {
        const [stored, currentTarget, extras] = await Promise.all([
            db.examPacks.get(original.id),
            db.targets.get(target.id),
            listCustomTopics(original.id),
        ]);
        if (!stored || stored.deletedAt !== null || !currentTarget || currentTarget.deletedAt !== null ||
            currentTarget.examId !== original.id || original.origin === 'curated' || stored.origin === 'curated') {
            throw new Error('This custom exam is no longer available.');
        }
        const current = mergeCustomTopics(unpack(stored), extras);
        const dateChanged = date !== target.dateOverride;
        if (JSON.stringify(current) !== JSON.stringify(original) ||
            (dateChanged && currentTarget.dateOverride !== target.dateOverride)) {
            throw new Error('This exam changed while you were editing. Close and reopen the editor to see the latest version.');
        }
        const saved = await saveCustomPack({ ...edited, id: stored.id, family: stored.family, lastVerified: null });
        // The editor includes these topics in the draft; keep one copy, with their original ids.
        if (extras.length > 0) await db.settings.delete(`${CUSTOM_TOPICS_PREFIX}${stored.id}`);
        if (dateChanged) await updateTarget(target.id, { dateOverride: date });
        return saved;
    });
}

/**
 * Populates a custom exam's syllabus from Adaptive Planner roadmap items when the exam
 * currently has no topics, keeping Syllabus, Roadmap, Today, and Focus in sync.
 */
export async function syncRoadmapToCustomPack(
    examId: string,
    items: ReadonlyArray<{ week: number; subject: string; topic: string; description?: string }>,
): Promise<boolean> {
    if (!examId.startsWith('custom-') || items.length === 0) return false;
    const db = requireDb();
    const bySubject = new Map<string, Array<{ name: string; desc: string }>>();
    for (const item of items) {
        const subject = item.subject?.trim() || 'Core Modules';
        const parts = (item.topic || '')
            .split('|')
            .map(s => s.trim())
            .filter(Boolean);
        const list = bySubject.get(subject) ?? [];
        for (const p of parts) {
            if (!list.some(x => x.name.toLowerCase() === p.toLowerCase())) {
                list.push({ name: p, desc: (item.description || '').trim() });
            }
        }
        if (list.length > 0) bySubject.set(subject, list);
    }
    if (bySubject.size === 0) return false;

    const subIds = new Set<string>();
    // Progress is stored per exam by topic id, so ids must be unique across the whole pack.
    const topIds = new Set<string>();
    const subjects = [...bySubject.entries()].map(([name, topics], idx) => {
        let subId = slugifyId(name) || `sub-${idx + 1}`;
        while (subIds.has(subId)) subId = `${subId}-${idx + 1}`;
        subIds.add(subId);
        return {
            id: subId,
            name,
            topics: topics.map((t, ti) => {
                let tid = slugifyId(t.name) || `topic-${ti + 1}`;
                while (topIds.has(tid)) tid = `${tid}-${ti + 1}`;
                topIds.add(tid);
                return {
                    id: tid,
                    name: t.name,
                    tags: [],
                    subtopics: t.desc ? [t.desc] : [],
                };
            }),
        };
    });

    return db.transaction('rw', db.examPacks, db.settings, async () => {
        const [stored, extras] = await Promise.all([db.examPacks.get(examId), listCustomTopics(examId)]);
        if (!stored || stored.deletedAt !== null || extras.length > 0 ||
            stored.stages.some(s => s.papers.some(p => p.subjects.some(su => su.topics.length > 0)))) {
            return false;
        }
        await saveCustomPack({
            ...stored,
            stages: [{
                id: stored.stages[0]?.id || 'exam',
                name: stored.stages[0]?.name || 'Study Plan',
                papers: [
                    {
                        id: 'syllabus',
                        name: `${stored.shortName} Syllabus`,
                        marks: null,
                        durationMin: null,
                        questions: null,
                        negativeMarking: null,
                        qualifying: false,
                        mode: 'other',
                        subjects,
                    },
                ],
            }],
        });
        return true;
    });
}
