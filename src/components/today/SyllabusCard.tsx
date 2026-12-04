import { Button, Card, CardHeader, ProgressRing } from '@/design-kit/ui';
import { syllabusProgress } from '@/domain/exam/selectors';
import { useActiveTarget, useTopicProgress } from '@/db/hooks';
import { Skeleton } from './Skeleton';

export function SyllabusCard() {
    const { target, pack, loading } = useActiveTarget();
    const progress = useTopicProgress(target?.examId);

    let body;
    if (loading || (target && pack && progress === undefined)) {
        body = <Skeleton className="h-24" />;
    } else if (!target) {
        body = <p className="text-base text-muted">Pick an exam to track its syllabus.</p>;
    } else if (!pack || !progress) {
        // useActiveTarget has finished, so a null pack means this exam has no syllabus in the app yet.
        body = <p className="text-base text-muted">The syllabus for this exam is not in the app yet.</p>;
    } else {
        const p = syllabusProgress(pack, progress);
        body = p.total === 0 ? (
            <p className="text-base text-muted">This exam&apos;s official notice lists sections only.</p>
        ) : (
            <div className="flex items-center gap-4">
                <ProgressRing value={p.percent} label={`${pack.shortName} syllabus progress`} size={96}>
                    {p.percent}%
                </ProgressRing>
                <ul className="text-sm text-muted">
                    <li><span className="font-bold tabular-nums text-text">{p.done}</span> done</li>
                    <li><span className="font-bold tabular-nums text-text">{p.inProgress}</span> in progress</li>
                    <li><span className="font-bold tabular-nums text-text">{p.total}</span> topics in total</li>
                </ul>
            </div>
        );
    }

    return (
        <Card>
            <CardHeader
                title={pack ? `${pack.shortName} syllabus` : 'Syllabus'}
                action={<Button href="/syllabus" variant="ghost">Open syllabus</Button>}
            />
            {body}
        </Card>
    );
}
