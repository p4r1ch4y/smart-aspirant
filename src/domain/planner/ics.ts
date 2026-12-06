// Maps planner cards and tasks to the legacy DayPlan shape that src/utils/calendar.ts exports.
import type { PlannerTask } from '@/db/types';
import { TaskStatus, type DayPlan, type Task } from '@/types/tracker';
import type { TodayCard } from './today';
const toTask = (id: string, c: { title: string; minutes: number; subject: string; kind: 'review' | 'other' }): Task => ({
    id,
    title: c.title,
    description: '',
    durationMinutes: c.minutes,
    status: TaskStatus.PENDING,
    type: c.kind === 'review' ? 'REVIEW' : 'CORE',
    subject: c.subject || 'General',
    topic: c.title,
});
/** Today's visible cards as one day. Locked cards are included (they are still planned). */
export function dayPlanFromCards(dateKey: string, cards: readonly TodayCard[]): DayPlan {
    return {
        id: dateKey,
        date: dateKey,
        tasks: cards.map(c => toTask(c.key.replace(/[^A-Za-z0-9]/g, '-'), { title: c.title, minutes: c.minutes, subject: c.subject, kind: c.kind === 'review' ? 'review' : 'other' })),
    };
}
/** Stored pending tasks planned for one future day. */
export function dayPlanFromTasks(dateKey: string, tasks: readonly PlannerTask[]): DayPlan {
    return {
        id: dateKey,
        date: dateKey,
        tasks: tasks
            .filter(t => t.list === 'today' && t.status === 'pending' && t.dateKey === dateKey)
            .map(t => toTask(t.id, { title: t.title, minutes: t.minutes, subject: t.subject, kind: 'other' })),
    };
}
