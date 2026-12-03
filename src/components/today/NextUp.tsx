import { Button, Card, CardHeader } from '@/design-kit/ui';
import { formatMinutes } from './helpers';
import { Skeleton } from './Skeleton';

export interface PendingTask {
    id: string;
    title: string;
    subject: string;
    durationMinutes: number;
}

export interface SyllabusNext {
    kind: 'review' | 'continue';
    topicName: string;
    subjectName: string;
    examShortName: string;
    focusHref: string;
}

function Stat({ label, value }: { label: string; value: string | undefined }) {
    return (
        <div className="flex-1 rounded-control bg-surface-2 p-3">
            {value === undefined ? <Skeleton className="h-7 w-16" /> : (
                <p className="text-xl font-bold tabular-nums text-text">{value}</p>
            )}
            <p className="text-sm text-muted">{label}</p>
        </div>
    );
}

export function NextUp({
    task, suggestion, onStart, minutes, streak, plannerReady,
}: {
    task: PendingTask | null;
    suggestion?: SyllabusNext | null;
    onStart: (id: string) => void;
    minutes: number | undefined;
    streak: number | undefined;
    plannerReady: boolean;
}) {
    return (
        <Card>
            <CardHeader title="Next up" />
            {!plannerReady ? (
                <Skeleton className="h-14" />
            ) : task ? (
                <div className="flex flex-col gap-3">
                    <div>
                        <p className="text-base font-semibold text-text">{task.title}</p>
                        <p className="text-sm text-muted">
                            {[task.subject, formatMinutes(task.durationMinutes)].filter(Boolean).join(' - ')}
                        </p>
                    </div>
                    <Button size="lg" icon="play_arrow" onClick={() => onStart(task.id)}>Start</Button>
                </div>
            ) : suggestion ? (
                <div className="flex flex-col gap-3">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                            {suggestion.kind === 'review' ? 'Spaced review due' : 'In progress'}
                        </p>
                        <p className="text-base font-semibold text-text">{suggestion.topicName}</p>
                        <p className="text-sm text-muted">
                            {`${suggestion.examShortName} - ${suggestion.subjectName}`}
                        </p>
                    </div>
                    <Button href={suggestion.focusHref} size="lg" icon={suggestion.kind === 'review' ? 'event_repeat' : 'timer'}>
                        {suggestion.kind === 'review' ? 'Start 25m review' : 'Focus on this'}
                    </Button>
                </div>
            ) : (
                <Button href="/tracker" size="lg" icon="timer" className="w-full">Start a focus session</Button>
            )}
            <div className="mt-4 flex gap-3">
                <Stat label="Studied today" value={minutes === undefined ? undefined : formatMinutes(minutes)} />
                <Stat label="Day streak" value={streak === undefined ? undefined : String(streak)} />
            </div>
        </Card>
    );
}
