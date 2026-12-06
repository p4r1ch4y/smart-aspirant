'use client';
import { Button, Card, ListRow } from '@/design-kit/ui';
import { dayLabel, formatMinutes } from '@/components/today/helpers';
import { syllabusProgress } from '@/domain/exam/selectors';
import { addDaysToKey } from '@/domain/exam/revision';
import { paceFor } from '@/domain/planner/pace';
import { daysBetweenKeys } from '@/utils/date';
import { MoreSection } from './MoreSection';
import type { PlannerApi } from './usePlanner';
import type { TodayPlan } from './useTodayPlan';

const DAYS = 7;

/** Pace against the exam date, in neutral words. Without a date it points to Exams. */
function PaceCard({ plan }: { plan: TodayPlan }) {
    if (!plan.pack) return null;
    const { total, done } = syllabusProgress(plan.pack, plan.progress);
    const left = total - done;
    const days = plan.examDateKey ? daysBetweenKeys(plan.todayKey, plan.examDateKey) : null;
    const pace = paceFor({ topicsLeft: left, daysToExam: days, dailyMinutes: plan.dailyMinutes });
    return (
        <Card className="flex flex-col gap-1">
            <h2 className="text-xl font-bold leading-7 text-text">Pace</h2>
            <p className="text-base text-muted">{left} of {total} topics left.</p>
            {pace ? (
                <p className="text-base text-text">{pace.label}</p>
            ) : (
                <ListRow icon="event" title="Set an exam date to see your pace" subtitle="Add it under Exams" href="/exams" />
            )}
        </Card>
    );
}

export function WeekView({ plan, run, onAdd }: { plan: TodayPlan; run: PlannerApi['run']; onAdd: () => void }) {
    const keys = Array.from({ length: DAYS }, (_, i) => addDaysToKey(plan.todayKey, i));
    const rows = keys.map(key => {
        if (key === plan.todayKey) {
            return { key, count: plan.cards.length, minutes: plan.cards.reduce((n, c) => n + c.minutes, 0) };
        }
        const mine = plan.tasks.filter(t => t.list === 'today' && t.status === 'pending' && t.dateKey === key);
        return { key, count: mine.length, minutes: mine.reduce((n, t) => n + t.minutes, 0) };
    });
    const total = rows.reduce((n, r) => n + r.minutes, 0);
    return (
        <div className="flex flex-col gap-4">
            <Card>
                <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
                    <h2 className="text-xl font-bold leading-7 text-text">This week</h2>
                    <Button icon="add" variant="secondary" onClick={onAdd}>Add task</Button>
                </div>
                <p className="mb-1 text-sm text-muted">{formatMinutes(total)} planned over the next 7 days.</p>
                <ul className="flex flex-col divide-y divide-border">
                    {rows.map(r => (
                        <li key={r.key} className="flex min-h-14 items-center justify-between gap-3 py-2">
                            <span className="text-base font-medium text-text">{r.key === plan.todayKey ? 'Today' : dayLabel(r.key)}</span>
                            <span className="text-sm text-muted">
                                {r.count ? `${r.count} ${r.count === 1 ? 'task' : 'tasks'}, ${formatMinutes(r.minutes)}` : 'Open'}
                            </span>
                        </li>
                    ))}
                </ul>
            </Card>
            <PaceCard plan={plan} />
            <Card className="p-2 sm:p-2">
                <ListRow icon="account_tree" title="Syllabus roadmap" subtitle="See every topic on your map" href="/roadmap" />
            </Card>
            <MoreSection todayKey={plan.todayKey} run={run} />
        </div>
    );
}
