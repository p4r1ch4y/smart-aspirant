// Pure builders for the Week view's activity heatmap and day tree. They read shared Dexie data
// (focus sessions, finished planner tasks, finished derived cards) and return plain rows.
import { addDaysToKey } from '@/domain/exam/revision';
import type { PlannerDay, PlannerTask, StudySession } from '@/db/types';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';
export interface ActivityItem {
    id: string;
    dateKey: string;
    kind: 'focus' | 'task' | 'review';
    title: string;
    subject: string;
    minutes: number;
}
export interface TopicLookup {
    (examId: string, topicId: string): { name: string; subject: string } | null;
}
export const NO_SUBJECT = 'General';
export const HEATMAP_WEEKS = 8;
export const TREE_PAGE = 14;
const dayOf = (ms: number) => toLocalDateKey(new Date(ms));
export interface ActivityInput {
    tasks: readonly PlannerTask[];
    sessions: readonly StudySession[];
    days: readonly PlannerDay[];
    lookup: TopicLookup;
}
/**
 * One row per focus session, finished task and finished review/new-topic card.
 * A finished task whose topic already has a focus session that day is skipped, so its time
 * is counted once (as the focus minutes).
 */
export function buildActivity({ tasks, sessions, days, lookup }: ActivityInput): ActivityItem[] {
    const out: ActivityItem[] = [];
    const focused = new Set<string>();
    for (const s of sessions) {
        if (s.deletedAt !== null) continue;
        const hit = s.examId && s.topicId ? lookup(s.examId, s.topicId) : null;
        if (s.examId && s.topicId) focused.add(`${s.dateKey}|${s.examId}|${s.topicId}`);
        out.push({
            id: `s:${s.id}`, dateKey: s.dateKey, kind: 'focus', minutes: s.minutes,
            title: hit?.name ?? (s.label.trim() || 'Focus session'),
            subject: hit?.subject ?? NO_SUBJECT,
        });
    }
    for (const t of tasks) {
        if (t.deletedAt !== null || t.status !== 'done' || t.doneAt === null) continue;
        const dateKey = dayOf(t.doneAt);
        if (t.examId && t.topicId && focused.has(`${dateKey}|${t.examId}|${t.topicId}`)) continue;
        out.push({ id: `t:${t.id}`, dateKey, kind: 'task', title: t.title, subject: t.subject.trim() || NO_SUBJECT, minutes: t.minutes });
    }
    for (const d of days) {
        if (d.deletedAt !== null) continue;
        for (const key of d.doneKeys) {
            const [kind, examId, ...rest] = key.split(':');
            const topicId = rest.join(':');
            if ((kind !== 'r' && kind !== 'n') || !examId || !topicId) continue;
            if (focused.has(`${d.dateKey}|${examId}|${topicId}`)) continue;
            const hit = lookup(examId, topicId);
            out.push({
                id: `d:${d.dateKey}:${key}`, dateKey: d.dateKey, kind: 'review', minutes: 0,
                title: hit?.name ?? 'Syllabus topic', subject: hit?.subject ?? NO_SUBJECT,
            });
        }
    }
    return out;
}
/** Subjects that appear in the items, sorted by name. */
export const subjectsOf = (items: readonly ActivityItem[]): string[] =>
    [...new Set(items.map(i => i.subject))].sort((a, b) => a.localeCompare(b));
export type HeatLevel = 0 | 1 | 2 | 3;
/** 0 = nothing, 1 = under 30 min (or a finished topic with no time), 2 = 30 to 89 min, 3 = 90 min or more. */
export function levelFor(minutes: number, count: number): HeatLevel {
    if (count === 0) return 0;
    if (minutes >= 90) return 3;
    if (minutes >= 30) return 2;
    return 1;
}
export interface HeatCell {
    dateKey: string;
    minutes: number;
    count: number;
    level: HeatLevel;
    /** After today: drawn empty and not tappable. */
    future: boolean;
}
/** Monday = 0 ... Sunday = 6 */
const mondayIndex = (key: string): number => ((parseLocalDateKey(key)?.getDay() ?? 1) + 6) % 7;
/**
 * The last `weeks` weeks as rows of seven days (Monday first), ending with the week of todayKey.
 * `subject` null means all subjects.
 */
export function heatmapRows(items: readonly ActivityItem[], todayKey: string, subject: string | null, weeks = HEATMAP_WEEKS): HeatCell[][] {
    const byDay = new Map<string, { minutes: number; count: number }>();
    for (const i of items) {
        if (subject !== null && i.subject !== subject) continue;
        const cur = byDay.get(i.dateKey) ?? { minutes: 0, count: 0 };
        byDay.set(i.dateKey, { minutes: cur.minutes + i.minutes, count: cur.count + 1 });
    }
    const monday = addDaysToKey(todayKey, -mondayIndex(todayKey));
    const start = addDaysToKey(monday, -7 * (weeks - 1));
    const rows: HeatCell[][] = [];
    for (let w = 0; w < weeks; w++) {
        const row: HeatCell[] = [];
        for (let d = 0; d < 7; d++) {
            const dateKey = addDaysToKey(start, w * 7 + d);
            const v = byDay.get(dateKey) ?? { minutes: 0, count: 0 };
            row.push({ dateKey, minutes: v.minutes, count: v.count, level: levelFor(v.minutes, v.count), future: dateKey > todayKey });
        }
        rows.push(row);
    }
    return rows;
}
export interface TreeGroup {
    subject: string;
    minutes: number;
    items: ActivityItem[];
}
export interface TreeDay {
    dateKey: string;
    minutes: number;
    count: number;
    groups: TreeGroup[];
}
/**
 * Days with activity, newest first, each with its items grouped by subject (largest first).
 * Days after todayKey are ignored. `limit` caps how many days come back.
 */
export function treeDays(items: readonly ActivityItem[], todayKey: string, subject: string | null, limit = TREE_PAGE): { days: TreeDay[]; total: number } {
    const byDay = new Map<string, ActivityItem[]>();
    for (const i of items) {
        if (i.dateKey > todayKey || (subject !== null && i.subject !== subject)) continue;
        byDay.set(i.dateKey, [...(byDay.get(i.dateKey) ?? []), i]);
    }
    const keys = [...byDay.keys()].sort().reverse();
    const days = keys.slice(0, limit).map(dateKey => {
        const list = byDay.get(dateKey) ?? [];
        const groups = new Map<string, TreeGroup>();
        for (const i of list) {
            const g = groups.get(i.subject) ?? { subject: i.subject, minutes: 0, items: [] };
            g.minutes += i.minutes;
            g.items.push(i);
            groups.set(i.subject, g);
        }
        return {
            dateKey,
            minutes: list.reduce((n, i) => n + i.minutes, 0),
            count: list.length,
            groups: [...groups.values()].sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject)),
        };
    });
    return { days, total: keys.length };
}
