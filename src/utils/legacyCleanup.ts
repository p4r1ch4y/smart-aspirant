import { DayPlan, Task } from '@/types/tracker';

// Earlier builds seeded every guest with 28 days of random demo history
// (two fixed tasks) and saved it, so it leaked into real progress, exports
// and cloud sync. These are the exact seeded tasks; nothing else matches.
const SEEDED_TASKS: ReadonlyArray<Pick<Task, 'id' | 'title' | 'subject' | 'topic'>> = [
    { id: '1', title: 'Components', subject: 'Frontend', topic: 'React' },
    { id: '2', title: 'Data Types', subject: 'CS Basics', topic: 'Variables' },
];

const isSeededTask = (t: Task) =>
    SEEDED_TASKS.some(s => s.id === t.id && s.title === t.title && s.subject === t.subject && s.topic === t.topic);

/** Removes seeded demo tasks, and days left with no tasks and no notes. */
export function stripSeededMockHistory(history: DayPlan[]): DayPlan[] {
    return history
        .map(day => ({ ...day, tasks: (day.tasks || []).filter(t => !isSeededTask(t)) }))
        .filter(day => day.tasks.length > 0 || Boolean(day.reflection || day.mood || day.aiReasoning));
}
