import type { ExamPack, Stage, Topic } from './schema';
import type { Target, TopicProgress } from '@/db/types';

export interface NextExamDate {
    date: string;
    stageId: string;
    stageName: string;
    /** Compact label for chips and cards. */
    stageShortName: string;
    source: 'override' | 'cycle';
}

/**
 * Compact label for a stage: the pack's shortName, else a label derived from the
 * official name (text in brackets, or the part before "/" or ":"), capped at 24 chars.
 */
export function stageShortName(stage: Pick<Stage, 'name' | 'shortName'>): string {
    if (stage.shortName) return stage.shortName;
    const name = stage.name;
    const inBrackets = /\(([^)]+)\)/.exec(name)?.[1]?.trim();
    if (inBrackets && inBrackets.length <= 24) return inBrackets;
    const firstPart = name.split(/[/:]/)[0].trim();
    if (firstPart && firstPart.length <= 24) return firstPart;
    return name.length <= 24 ? name : `${name.slice(0, 22).trimEnd()}...`;
}

type TargetLike = Pick<Target, 'cycleYear' | 'stageFocus' | 'dateOverride'>;

/** Next upcoming exam date for a target. Never returns a date before todayKey. */
export function nextExamDate(target: TargetLike, pack: ExamPack | null, todayKey: string): NextExamDate | null {
    const stages = pack?.stages ?? [];
    const focus = target.stageFocus ? stages.find(s => s.id === target.stageFocus) : undefined;
    const stageName = (id: string) => stages.find(s => s.id === id)?.name ?? id;
    const shortOf = (id: string) => {
        const st = stages.find(s => s.id === id);
        return st ? stageShortName(st) : id;
    };

    if (target.dateOverride && target.dateOverride >= todayKey) {
        const id = focus?.id ?? stages[0]?.id ?? '';
        return { date: target.dateOverride, stageId: id, stageName: id ? stageName(id) : '', stageShortName: id ? shortOf(id) : '', source: 'override' };
    }
    if (!pack) return null;

    // Stage ids in exam order first, then any dated ids the stage list does not name.
    const stageOrder = (dates: Record<string, string>) => [
        ...stages.map(s => s.id).filter(id => id in dates),
        ...Object.keys(dates).filter(id => !stages.some(s => s.id === id)),
    ];

    // With a stage focus, only that stage counts. Without one, the earliest stage that is
    // still ahead wins, so a finished prelims hands over to the mains date.
    const pick = (cycle: ExamPack['cycles'][number]): NextExamDate | null => {
        const dates = cycle.stageDates;
        const candidates = target.stageFocus ? [target.stageFocus] : stageOrder(dates);
        let stageId: string | undefined;
        for (const id of candidates) {
            const d = dates[id];
            if (d && d >= todayKey && (!stageId || d < dates[stageId])) stageId = id;
        }
        if (!stageId) return null;
        return { date: dates[stageId], stageId, stageName: stageName(stageId), stageShortName: shortOf(stageId), source: 'cycle' };
    };

    if (target.cycleYear != null) {
        const cycle = pack.cycles.find(c => c.year === target.cycleYear);
        if (cycle) return pick(cycle);
    }
    let best: NextExamDate | null = null;
    for (const cycle of pack.cycles) {
        const found = pick(cycle);
        if (found && (!best || found.date < best.date)) best = found;
    }
    return best;
}

export interface FlatTopic {
    stageId: string;
    stageName: string;
    paperId: string;
    paperName: string;
    subjectId: string;
    subjectName: string;
    topic: Topic;
}

export function flattenTopics(pack: ExamPack): FlatTopic[] {
    const out: FlatTopic[] = [];
    for (const stage of pack.stages) {
        for (const paper of stage.papers) {
            for (const subject of paper.subjects) {
                for (const topic of subject.topics) {
                    out.push({
                        stageId: stage.id,
                        stageName: stage.name,
                        paperId: paper.id,
                        paperName: paper.name,
                        subjectId: subject.id,
                        subjectName: subject.name,
                        topic,
                    });
                }
            }
        }
    }
    return out;
}

export interface SyllabusProgress {
    total: number;
    done: number;
    inProgress: number;
    percent: number;
}

/** Counts unique topic ids (a topic reused across papers counts once). */
export function syllabusProgress(pack: ExamPack, progress: ReadonlyMap<string, TopicProgress>): SyllabusProgress {
    const ids = new Set(flattenTopics(pack).map(f => f.topic.id));
    let done = 0;
    let inProgress = 0;
    for (const id of ids) {
        const status = progress.get(id)?.status;
        if (status === 'done') done++;
        else if (status === 'in-progress') inProgress++;
    }
    const total = ids.size;
    return { total, done, inProgress, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Taxonomy tags used by two or more packs -> the exam ids that use them. */
export function sharedTopicTags(packs: readonly ExamPack[]): Map<string, string[]> {
    const byTag = new Map<string, Set<string>>();
    for (const pack of packs) {
        for (const { topic } of flattenTopics(pack)) {
            for (const tag of topic.tags) {
                if (!byTag.has(tag)) byTag.set(tag, new Set());
                byTag.get(tag)!.add(pack.id);
            }
        }
    }
    const out = new Map<string, string[]>();
    for (const [tag, ids] of byTag) if (ids.size >= 2) out.set(tag, [...ids]);
    return out;
}
