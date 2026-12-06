import type { AddPlannerTaskInput } from '@/db/plannerRepo';
import type { FlatTopic } from '@/domain/exam/selectors';
import type { TimetableEntry } from '@/services/plannerAi';
/** A timetable line the user can keep, edit or drop before it becomes a task. */
export interface ProposalRow extends TimetableEntry {
    include: boolean;
}
export const toProposal = (entries: readonly TimetableEntry[]): ProposalRow[] => entries.map(e => ({ ...e, include: true }));
/**
 * Turns the rows the user kept into tasks. Dates before today move to today; rows whose topic is not
 * in the syllabus are dropped. Stored with source "ai" so they stay marked as AI-made.
 */
export function tasksFromProposal(rows: readonly ProposalRow[], flat: readonly FlatTopic[], examId: string, todayKey: string): AddPlannerTaskInput[] {
    const byId = new Map(flat.map(f => [f.topic.id, f]));
    const out: AddPlannerTaskInput[] = [];
    for (const r of rows) {
        const hit = byId.get(r.topicId);
        if (!r.include || !hit) continue;
        out.push({
            title: hit.topic.name, minutes: r.minutes, kind: 'topic', list: 'today', dateKey: r.dateKey < todayKey ? todayKey : r.dateKey,
            examId, topicId: r.topicId, subject: hit.subjectName, source: 'ai',
        });
    }
    return out;
}
