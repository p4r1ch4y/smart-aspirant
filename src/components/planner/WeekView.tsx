'use client';
import { useState } from 'react';
import { Button, Card, ListRow, useToast } from '@/design-kit/ui';
import { dayLabel, formatMinutes } from '@/components/today/helpers';
import { syllabusProgress } from '@/domain/exam/selectors';
import { addDaysToKey } from '@/domain/exam/revision';
import { paceFor } from '@/domain/planner/pace';
import { dayPlanFromCards, dayPlanFromTasks } from '@/domain/planner/ics';
import { downloadICS, generateICS, generateICSForPlans } from '@/utils/calendar';
import { daysBetweenKeys } from '@/utils/date';
import { ActivityCard } from './ActivityCard';
import { MoreSection } from './MoreSection';
import { TimetableSheet } from './TimetableSheet';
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

/** Exports the plan to a calendar file. Nothing leaves the device: the file is made in the browser. */
function CalendarCard({ plan }: { plan: TodayPlan }) {
    const toast = useToast();
    const keys = Array.from({ length: DAYS }, (_, i) => addDaysToKey(plan.todayKey, i));
    const days = () => keys.map(k => (k === plan.todayKey ? dayPlanFromCards(k, plan.cards) : dayPlanFromTasks(k, plan.tasks)));
    const save = (name: string, ics: string, count: number) => {
        if (count === 0) {
            toast.show('Nothing planned to export yet.', 'info');
            return;
        }
        downloadICS(name, ics);
        toast.show('Calendar file saved.', 'success');
    };
    const exportToday = () => save(`smart-aspirant-${plan.todayKey}.ics`, generateICS(dayPlanFromCards(plan.todayKey, plan.cards)), plan.cards.length);
    const exportWeek = () => {
        const list = days();
        save(`smart-aspirant-week-${plan.todayKey}.ics`, generateICSForPlans(list), list.reduce((n, d) => n + d.tasks.length, 0));
    };
    return (
        <Card className="flex flex-col gap-3">
            <h2 className="text-xl font-bold leading-7 text-text">Calendar</h2>
            <p className="text-base text-muted">Save your plan as an .ics file for Google Calendar, Apple Calendar or Outlook. Made on your device.</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button icon="event_available" variant="secondary" onClick={exportToday}>Export today (.ics)</Button>
                <Button icon="date_range" variant="secondary" onClick={exportWeek}>Export this week (.ics)</Button>
            </div>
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
    const [importing, setImporting] = useState(false);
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
            <ActivityCard plan={plan} />
            <CalendarCard plan={plan} />
            <Card className="p-2 sm:p-2">
                <ListRow icon="auto_awesome" title="Import a timetable" subtitle="Paste a coaching timetable. AI proposes tasks, you accept." onClick={() => setImporting(true)} />
                <ListRow icon="account_tree" title="Syllabus roadmap" subtitle="See every topic on your map" href="/roadmap" />
            </Card>
            <MoreSection todayKey={plan.todayKey} run={run} />
            <TimetableSheet open={importing} onClose={() => setImporting(false)} examId={plan.pack?.id ?? null} flat={plan.flat} todayKey={plan.todayKey} run={run} />
        </div>
    );
}
