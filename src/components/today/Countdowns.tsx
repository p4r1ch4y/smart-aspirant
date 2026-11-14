import { Button, Card } from '@/design-kit/ui';
import { CATALOG } from '@/data/exams/catalog';
import { nextExamDate } from '@/domain/exam/selectors';
import { useExamPack } from '@/db/hooks';
import type { Target } from '@/db/types';
import { daysLeft } from './helpers';
import { parseLocalDateKey } from '@/utils/date';

const fullDate = (key: string) =>
    parseLocalDateKey(key)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) ?? key;
import { Skeleton } from './Skeleton';

function CountdownCard({ target, todayKey }: { target: Target; todayKey: string }) {
    const pack = useExamPack(target.examId);
    if (pack === undefined) return <Skeleton className="h-36 min-w-56 snap-start sm:min-w-0" />;
    const name = pack?.shortName ?? CATALOG.find(c => c.id === target.examId)?.shortName ?? target.examId;
    const next = nextExamDate(target, pack, todayKey);
    const left = next ? daysLeft(next.date, todayKey) : null;

    return (
        <Card className="min-w-56 snap-start sm:min-w-0">
            <p className="text-base font-bold text-text">{name}</p>
            {next && left !== null ? (
                <>
                    <p className="truncate text-sm text-muted">{next.stageShortName || 'Next exam'}</p>
                    <p className="mt-2 text-4xl font-extrabold leading-none tabular-nums text-text">
                        {left === 0 ? 'Exam day' : left}
                    </p>
                    {left !== 0 ? <p className="text-sm text-muted">{left === 1 ? 'day left' : 'days left'}</p> : null}
                    <p className="mt-2 text-xs text-muted">
                        {next.source === 'override' ? 'Your date' : 'Official date'}: {fullDate(next.date)}
                    </p>
                </>
            ) : (
                <>
                    <p className="mt-2 text-sm text-muted">No exam date yet.</p>
                    <Button href="/exams" variant="secondary" className="mt-3">Set date</Button>
                </>
            )}
        </Card>
    );
}

export function Countdowns({ targets, todayKey }: { targets: Target[] | undefined; todayKey: string }) {
    if (targets === undefined) return <Skeleton className="h-36" />;
    const sorted = [...targets].sort((a, b) => a.priority - b.priority);
    return (
        <section aria-label="Exam countdowns">
            <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:scroll-px-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-1">
                {sorted.map(t => <CountdownCard key={t.id} target={t} todayKey={todayKey} />)}
            </div>
        </section>
    );
}
