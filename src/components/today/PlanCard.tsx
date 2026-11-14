import { Button, Card, CardHeader, cx } from '@/design-kit/ui';
import { formatMinutes } from './helpers';
import { Skeleton } from './Skeleton';

export interface PlanTask {
    id: string;
    title: string;
    subject: string;
    durationMinutes: number;
    status: string;
}

const CHIP: Record<string, { label: string; cls: string }> = {
    COMPLETED: { label: 'Done', cls: 'bg-success/15 text-success' },
    SKIPPED: { label: 'Skipped', cls: 'bg-surface-2 text-muted' },
    PENDING: { label: 'Pending', cls: 'bg-warning/15 text-warning' },
    PARTIAL: { label: 'Partial', cls: 'bg-warning/15 text-warning' },
};

export function PlanCard({ tasks, ready }: { tasks: PlanTask[]; ready: boolean }) {
    return (
        <Card>
            <CardHeader
                title="Today's plan"
                action={tasks.length > 0 ? <Button href="/adaptive-tracker" variant="ghost">Open planner</Button> : undefined}
            />
            {!ready ? (
                <Skeleton className="h-24" />
            ) : tasks.length === 0 ? (
                <div className="flex flex-col items-start gap-3">
                    <p className="text-base text-muted">No plan for today yet</p>
                    <Button href="/adaptive-tracker" variant="secondary">Open planner</Button>
                </div>
            ) : (
                <ul className="flex flex-col divide-y divide-border">
                    {tasks.map(t => {
                        const chip = CHIP[t.status] ?? CHIP.PENDING;
                        return (
                            <li key={t.id} className="flex min-h-14 items-center gap-3 py-2">
                                <div className="min-w-0 flex-1">
                                    <p className={cx('truncate text-base font-medium text-text', t.status === 'COMPLETED' && 'line-through opacity-70')}>
                                        {t.title}
                                    </p>
                                    <p className="truncate text-sm text-muted">
                                        {[t.subject, formatMinutes(t.durationMinutes)].filter(Boolean).join(' - ')}
                                    </p>
                                </div>
                                <span className={cx('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', chip.cls)}>{chip.label}</span>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}
