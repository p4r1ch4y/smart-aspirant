'use client';
import { useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/today/Skeleton';
import { useMounted } from '@/components/today/hooks';
import { Segmented } from '@/design-kit/ui';
import { addPlannerTask, moveTask, updatePlannerTask } from '@/db';
import type { PlannerTask } from '@/db/types';
import { addDaysToKey } from '@/domain/exam/revision';
import { BacklogView } from './BacklogView';
import { TaskFormSheet, type TaskFormValues } from './Sheets';
import { TodayView } from './TodayView';
import { usePlanner } from './usePlanner';
import { WeekView } from './WeekView';

type View = 'today' | 'week' | 'backlog';
const VIEWS = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'Week' },
    { value: 'backlog', label: 'Backlog' },
] as const;
const isView = (v: string | null): v is View => v === 'today' || v === 'week' || v === 'backlog';

export function PlannerScreen() {
    const mounted = useMounted();
    if (!mounted) return <Skeleton className="h-64" />;
    return <PlannerBody />;
}

function PlannerBody() {
    const params = useSearchParams();
    const { todayKey, plan, run } = usePlanner();
    const param = params.get('view');
    const view: View = isView(param) ? param : 'today';
    const [form, setForm] = useState<{ task: PlannerTask | null; when: TaskFormValues['when'] } | null>(null);
    const setView = (next: View) => {
        const q = new URLSearchParams(params.toString());
        q.set('view', next);
        // The router would refetch the route for a query-only change; replaceState updates useSearchParams at once.
        window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}`);
    };
    const openAdd = useCallback((when: TaskFormValues['when']) => setForm({ task: null, when }), []);
    const openEdit = useCallback(
        (id: string) => setForm({ task: plan?.tasks.find(t => t.id === id) ?? null, when: 'today' }),
        [plan],
    );
    const save = (values: TaskFormValues): Promise<boolean> => {
        const task = form?.task ?? null;
        const list = values.when === 'backlog' ? 'backlog' : 'today';
        const dateKey = values.when === 'backlog' ? null
            : values.when === 'today' ? todayKey
                : task?.dateKey && task.dateKey > todayKey ? task.dateKey : addDaysToKey(todayKey, 1);
        const linked = values.topicId && plan?.pack ? { examId: plan.pack.id, topicId: values.topicId, kind: 'topic' as const } : { examId: null, topicId: null, kind: 'custom' as const };
        return run(async () => {
            if (!task) {
                await addPlannerTask({ title: values.title, minutes: values.minutes, subject: values.subject, list, dateKey, ...linked });
                return;
            }
            await updatePlannerTask(task.id, { title: values.title, minutes: values.minutes, subject: values.subject, ...linked });
            if (task.list !== list || (list === 'today' && task.dateKey !== dateKey)) await moveTask(task.id, list, dateKey ?? undefined);
        }, task ? 'Saved' : 'Task added');
    };
    return (
        <div className="flex flex-col gap-4">
            <h1 className="sr-only">Planner</h1>
            <Segmented aria-label="Planner view" options={VIEWS} value={view} onChange={setView} className="w-full" />
            {!plan ? (
                <Skeleton className="h-64" />
            ) : view === 'today' ? (
                <TodayView plan={plan} run={run} onAdd={() => openAdd('today')} onEdit={openEdit} />
            ) : view === 'week' ? (
                <WeekView plan={plan} run={run} onAdd={() => openAdd('tomorrow')} />
            ) : (
                <BacklogView tasks={plan.tasks} todayKey={todayKey} run={run} onAdd={() => openAdd('backlog')} onEdit={openEdit} />
            )}
            <TaskFormSheet
                open={form !== null}
                onClose={() => setForm(null)}
                task={form?.task ?? null}
                todayKey={todayKey}
                topics={plan?.flat ?? []}
                defaultWhen={form?.when}
                onSave={save}
            />
        </div>
    );
}
