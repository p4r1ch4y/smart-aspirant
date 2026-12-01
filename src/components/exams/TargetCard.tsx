'use client';

import { useState } from 'react';
import { reorderTargets, setActiveTargetId, useExamPack } from '@/db';
import type { Target } from '@/db/types';
import { flattenTopics } from '@/domain/exam/selectors';
import { Button, Card, IconButton, useToast } from '@/design-kit/ui';
import { CATALOG } from '@/data/exams/catalog';
import { toLocalDateKey } from '@/utils/date';
import { DATE_LABEL, describeDate, errorMessage, formatDateKey, moveId } from './helpers';
import { ExamEditorButton } from './ExamEditorSheet';
import { ChangeDateSheet, HoursSheet, RemoveSheet } from './TargetSheets';
import { Badge, Skeleton } from './ui';

export function TargetCard({ target, orderedIds, active }: {
    target: Target;
    orderedIds: readonly string[];
    active: boolean;
}) {
    const toast = useToast();
    const pack = useExamPack(target.examId);
    const [sheet, setSheet] = useState<'date' | 'hours' | 'remove' | null>(null);
    const index = orderedIds.indexOf(target.id);

    if (pack === undefined) {
        return (
            <Card className="space-y-3">
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-11 w-full" />
            </Card>
        );
    }

    const entry = CATALOG.find(e => e.id === target.examId);
    const shortName = pack?.shortName ?? entry?.shortName ?? target.examId;
    const fullName = pack?.name ?? entry?.name ?? 'Exam details not available';
    const body = pack?.body ?? entry?.body ?? '';
    const info = describeDate(target, pack, toLocalDateKey());
    const close = () => setSheet(null);

    const run = async (fn: () => Promise<void>) => {
        try {
            await fn();
        } catch (e) {
            toast.show(errorMessage(e), 'danger');
        }
    };
    const move = (dir: -1 | 1) => run(() => reorderTargets(moveId(orderedIds, target.id, dir)));
    const topicCount = pack ? flattenTopics(pack).length : 0;

    return (
        <Card className="space-y-3">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-bold leading-7 text-text">{shortName}</h3>
                        {active ? <Badge tone="primary">Active</Badge> : null}
                        {pack?.origin === 'custom' ? <Badge>Custom</Badge> : null}
                        {pack?.origin === 'researched' ? <Badge>AI-assisted</Badge> : null}
                    </div>
                    <p className="text-base text-text">{fullName}</p>
                    {body ? <p className="text-sm text-muted">{body}</p> : null}
                </div>
            </div>

            <div className="rounded-control bg-surface-2 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{DATE_LABEL[info.kind]}</p>
                {info.kind === 'none' ? (
                    <p className="text-sm text-muted">Set your own date to see a countdown.</p>
                ) : (
                    <p className="text-base font-semibold text-text">
                        {formatDateKey(info.date)}
                        {info.stageName ? <span className="font-normal text-muted"> ({info.stageName})</span> : null}
                    </p>
                )}
                <p className="text-sm text-muted">
                    {target.weeklyHours != null ? `${target.weeklyHours} hours per week` : 'Weekly hours not set'}
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {active ? null : (
                    <Button variant="secondary" icon="check_circle" onClick={() => run(() => setActiveTargetId(target.id))}>
                        Set active
                    </Button>
                )}
                <Button variant="secondary" icon="event" onClick={() => setSheet('date')}>Change date</Button>
                <Button variant="secondary" icon="schedule" onClick={() => setSheet('hours')}>Weekly hours</Button>
                {pack && pack.origin !== 'curated' ? (
                    <>
                        <ExamEditorButton pack={pack} target={target} mode="manual">Edit syllabus</ExamEditorButton>
                        <ExamEditorButton pack={pack} target={target} mode="research">
                            {topicCount > 0 ? 'Refresh with AI' : 'Fetch syllabus with AI'}
                        </ExamEditorButton>
                    </>
                ) : null}
                <IconButton variant="secondary" icon="arrow_upward" aria-label={`Move ${shortName} up`} disabled={index <= 0} onClick={() => move(-1)} />
                <IconButton variant="secondary" icon="arrow_downward" aria-label={`Move ${shortName} down`} disabled={index < 0 || index >= orderedIds.length - 1} onClick={() => move(1)} />
                <Button variant="ghost" icon="delete" className="text-danger" onClick={() => setSheet('remove')}>Remove</Button>
            </div>

            {sheet === 'date' ? <ChangeDateSheet open onClose={close} target={target} name={shortName} pack={pack} /> : null}
            {sheet === 'hours' ? <HoursSheet open onClose={close} target={target} name={shortName} /> : null}
            {sheet === 'remove' ? <RemoveSheet open onClose={close} target={target} name={shortName} /> : null}
        </Card>
    );
}
