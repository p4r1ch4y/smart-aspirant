import type { ExamPack, Stage } from '@/domain/exam/schema';
import type { Target } from '@/db/types';
import { nextExamDate, stageShortName } from '@/domain/exam/selectors';

export interface PlannerDefaults {
    name: string;
    mainGoal: string;
    /** Hours per day, 0.5 steps, clamped 1..14. */
    availabilityHours: number;
    /** Plain text list of the stage's topics, capped to SYLLABUS_CAP chars. */
    syllabus: string;
    examId: string;
    /** Extras the planner uses to build a starter plan. */
    examDateKey: string | null;
    stageId: string | null;
}

export const SYLLABUS_CAP = 4000;
const DEFAULT_HOURS = 4;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2027-05-23` -> `23 May 2027`. Returns the input when it is not a date key. */
export function formatDateKey(key: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return key;
    const month = MONTHS[Number(m[2]) - 1];
    if (!month) return key;
    return `${Number(m[3])} ${month} ${m[1]}`;
}

export function hoursPerDayFromWeekly(weeklyHours: number | null | undefined): number {
    if (weeklyHours == null || !Number.isFinite(weeklyHours) || weeklyHours <= 0) return DEFAULT_HOURS;
    const rounded = Math.round((weeklyHours / 7) * 2) / 2;
    return Math.min(14, Math.max(1, rounded));
}

function pickStage(pack: ExamPack | null, stageId: string | null | undefined): Stage | null {
    const stages = pack?.stages ?? [];
    return stages.find(s => s.id === stageId) ?? stages[0] ?? null;
}

/** Plain text outline of one stage: subject headings, topics, subtopics. Capped. */
export function syllabusText(stage: Stage | null, cap = SYLLABUS_CAP): string {
    if (!stage) return '';
    const lines: string[] = [];
    const seen = new Set<string>();
    for (const paper of stage.papers) {
        for (const subject of paper.subjects) {
            lines.push(`${subject.name}:`);
            for (const topic of subject.topics) {
                const key = `${subject.id}/${topic.id}`;
                if (seen.has(key)) continue;
                seen.add(key);
                lines.push(topic.subtopics.length > 0 ? `- ${topic.name} (${topic.subtopics.join('; ')})` : `- ${topic.name}`);
            }
        }
    }
    const text = lines.join('\n');
    if (text.length <= cap) return text;
    const cut = text.slice(0, cap);
    const lastBreak = cut.lastIndexOf('\n');
    return (lastBreak > cap / 2 ? cut.slice(0, lastBreak) : cut).trimEnd();
}

export function plannerDefaults(input: {
    name: string | null | undefined;
    target: Target;
    pack: ExamPack | null;
    todayKey: string;
}): PlannerDefaults {
    const { target, pack, todayKey } = input;
    const next = nextExamDate(target, pack, todayKey);
    const examName = pack?.shortName ?? target.examId;
    const stage = pickStage(pack, next?.stageId || target.stageFocus);
    const stageLabel = stage ? stageShortName(stage) : '';
    const goal = next
        ? `Clear ${examName}${stageLabel ? ` ${stageLabel}` : ''} by ${formatDateKey(next.date)}`
        : `Prepare for ${examName}`;
    return {
        name: (input.name ?? '').trim(),
        mainGoal: goal,
        availabilityHours: hoursPerDayFromWeekly(target.weeklyHours),
        syllabus: syllabusText(stage),
        examId: target.examId,
        examDateKey: next?.date ?? null,
        stageId: stage?.id ?? null,
    };
}
