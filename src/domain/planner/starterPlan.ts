import type { ExamPack } from '@/domain/exam/schema';
import { flattenTopics, type FlatTopic } from '@/domain/exam/selectors';
import { TaskStatus, type RoadmapItem, type Task } from '@/types/tracker';
import { daysBetweenKeys } from '@/utils/date';

/** Separator between topic names inside RoadmapItem.topic (read back by firstDayTasks). */
export const TOPIC_SEP = ' | ';
export const DEFAULT_WEEKS = 12;
export const MAX_WEEKS = 52;

export interface StarterPlanInput {
    pack: ExamPack | null;
    stageId?: string | null;
    startKey: string;
    examDateKey?: string | null;
    hoursPerDay: number;
}

/** Weeks from startKey to the exam date (rounded up, 1..52); DEFAULT_WEEKS when there is no usable date. */
export function planWeeks(startKey: string, examDateKey?: string | null): number {
    if (!examDateKey) return DEFAULT_WEEKS;
    const days = daysBetweenKeys(startKey, examDateKey);
    if (days == null || days <= 0) return DEFAULT_WEEKS;
    return Math.min(MAX_WEEKS, Math.max(1, Math.ceil(days / 7)));
}

/** Topics of one stage, interleaved so consecutive weeks rotate through subjects. */
function orderedTopics(pack: ExamPack, stageId: string | null | undefined): FlatTopic[] {
    const stage = pack.stages.find(s => s.id === stageId) ?? pack.stages[0];
    if (!stage) return [];
    const seen = new Set<string>();
    const bySubject = new Map<string, FlatTopic[]>();
    for (const f of flattenTopics(pack)) {
        if (f.stageId !== stage.id) continue;
        const key = `${f.subjectId}/${f.topic.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const list = bySubject.get(f.subjectName) ?? [];
        list.push(f);
        bySubject.set(f.subjectName, list);
    }
    const lists = [...bySubject.values()];
    const out: FlatTopic[] = [];
    for (let i = 0; lists.some(l => i < l.length); i++) {
        for (const l of lists) if (i < l.length) out.push(l[i]);
    }
    return out;
}

function clip(text: string, max: number): string {
    return text.length <= max ? text : `${text.slice(0, max - 3).trimEnd()}...`;
}

function hoursText(hoursPerDay: number): string {
    return Number.isInteger(hoursPerDay) ? String(hoursPerDay) : hoursPerDay.toFixed(1);
}

/**
 * Deterministic starter roadmap, no AI. One item per week; topics are spread evenly
 * over the weeks until the exam (12 weeks when no date), subjects round-robin.
 * Week 1 is ACTIVE, the rest LOCKED. Always returns at least one item.
 */
export function buildStarterRoadmap(input: StarterPlanInput): RoadmapItem[] {
    const hours = Math.min(14, Math.max(1, input.hoursPerDay || 4));
    const weeks = planWeeks(input.startKey, input.examDateKey);
    const topics = input.pack ? orderedTopics(input.pack, input.stageId) : [];

    if (topics.length === 0) {
        return [{
            id: 'week-0', week: 1, subject: 'Foundations', topic: 'Basics and setup',
            description: `Set up your study routine at about ${hoursText(hours)} hours a day and list what you need to cover.`,
            status: 'ACTIVE',
        }];
    }

    const perWeek = Math.max(1, Math.ceil(topics.length / weeks));
    const items: RoadmapItem[] = [];
    for (let i = 0; i < topics.length; i += perWeek) {
        const chunk = topics.slice(i, i + perWeek);
        const idx = items.length;
        const subjects = [...new Set(chunk.map(c => c.subjectName))];
        const subject = subjects.length <= 2 ? subjects.join(' + ') : `${subjects[0]} + ${subjects.length - 1} more`;
        const names = chunk.map(c => c.topic.name);
        items.push({
            id: `week-${idx}`,
            week: idx + 1,
            subject,
            topic: names.join(TOPIC_SEP),
            description: clip(`Cover ${names.join(', ')}. About ${hoursText(hours * 7)} hours this week.`, 300),
            status: idx === 0 ? 'ACTIVE' : 'LOCKED',
        });
    }
    return items;
}

function roundTo15(min: number): number {
    return Math.max(30, Math.min(90, Math.round(min / 15) * 15));
}

/** Day 1 tasks from the first roadmap week: up to two core topics plus a short orientation. */
export function firstDayTasks(roadmap: readonly RoadmapItem[], hoursPerDay = 4): Task[] {
    const first = roadmap[0];
    if (!first) return [];
    const topics = first.topic.split(TOPIC_SEP).map(t => t.trim()).filter(Boolean).slice(0, 2);
    const budget = Math.min(14, Math.max(1, hoursPerDay)) * 60;
    const each = roundTo15((budget * 0.7) / Math.max(1, topics.length));
    const tasks: Task[] = topics.map((topic, i) => ({
        id: `starter-d1-${i}`,
        title: `Study: ${topic}`,
        description: first.description,
        durationMinutes: each,
        status: TaskStatus.PENDING,
        type: 'CORE',
        subject: first.subject,
        topic,
    }));
    tasks.push({
        id: 'starter-d1-plan',
        title: 'Skim your syllabus and plan the week',
        description: 'Read through the week 1 topics and note what feels new.',
        durationMinutes: 15,
        status: TaskStatus.PENDING,
        type: 'OPTIONAL',
        subject: 'General',
        topic: 'Planning',
    });
    return tasks;
}
