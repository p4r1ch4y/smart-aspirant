/** Rough minutes one new syllabus topic takes. Shared with the Today builder. */
export const MINUTES_PER_TOPIC = 30;

export interface Pace {
    /** Topics per day needed to finish before the exam. */
    needed: number;
    /** Topics per day the daily minutes allow. */
    capacity: number;
    state: 'comfortable' | 'tight' | 'stretch';
    /** Neutral one-line wording, no alarm. */
    label: string;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Pace needed to cover the topics left. Null when there is no usable exam date. */
export function paceFor(input: { topicsLeft: number; daysToExam: number | null; dailyMinutes: number }): Pace | null {
    const { topicsLeft, daysToExam, dailyMinutes } = input;
    if (daysToExam === null || !Number.isFinite(daysToExam) || daysToExam <= 0) return null;
    const needed = round1(Math.max(0, topicsLeft) / daysToExam);
    const capacity = round1(Math.max(0, dailyMinutes) / MINUTES_PER_TOPIC);
    const state = needed <= capacity * 0.8 ? 'comfortable' : needed <= capacity ? 'tight' : 'stretch';
    const label = topicsLeft <= 0
        ? 'Every topic is covered. Keep revising.'
        : `${needed} topics a day covers what is left. Your daily time fits ${capacity}.`;
    return { needed, capacity, state, label };
}
