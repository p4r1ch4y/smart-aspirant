'use client';

import Link from 'next/link';
import { useState } from 'react';
import { setActiveTargetId, useActiveTarget, useExamPack, useTargets } from '@/db';
import type { Target } from '@/db';
import { nextExamDate } from '@/domain/exam/selectors';
import type { ExamPack } from '@/domain/exam/schema';
import { daysBetweenKeys, toLocalDateKey } from '@/utils/date';
import { Button, Chip, FOCUS_RING, Icon, ListRow, Sheet } from '@/design-kit/ui';
import { formatDaysLeft } from './navConfig';

function describe(target: Target, pack: ExamPack | null | undefined) {
    const todayKey = toLocalDateKey();
    const next = nextExamDate(target, pack ?? null, todayKey);
    const days = next ? daysBetweenKeys(todayKey, next.date) : null;
    return {
        name: pack?.shortName ?? target.examId,
        stage: next?.stageShortName ?? '',
        daysLabel: formatDaysLeft(days),
    };
}

function TargetRow({ target, active, onPick }: { target: Target; active: boolean; onPick: (id: string) => void }) {
    const pack = useExamPack(target.examId);
    const info = describe(target, pack);
    return (
        <ListRow
            title={info.name}
            subtitle={info.stage ? `${info.stage} · ${info.daysLabel}` : info.daysLabel}
            onClick={() => onPick(target.id)}
            trailing={
                active ? (
                    <>
                        <Icon name="check_circle" className="text-xl text-primary" />
                        <span className="sr-only">Active exam</span>
                    </>
                ) : (
                    <span className="w-5" />
                )
            }
        />
    );
}

/** Top-bar chip: active exam and days left. Opens a sheet to switch targets. */
export function ExamSwitcher() {
    const { target, pack, loading } = useActiveTarget();
    const targets = useTargets();
    const [open, setOpen] = useState(false);

    if (loading) return <div className="h-11 w-28" aria-hidden="true" />;

    if (!target) {
        return (
            <Link href="/welcome" className={`inline-flex min-h-11 items-center rounded-full ${FOCUS_RING}`}>
                <span className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary bg-primary/15 px-4 text-sm font-medium text-primary">
                    <Icon name="add" className="text-xl" />
                    Add your exam
                </span>
            </Link>
        );
    }

    const info = describe(target, pack);

    const pick = async (id: string) => {
        try {
            await setActiveTargetId(id);
        } catch {
            // Keep the sheet usable; the live query keeps showing the current exam.
        }
        setOpen(false);
    };

    return (
        <>
            <Chip icon="school" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Active exam ${info.name}, ${info.daysLabel}. Switch exam`}>
                <span className="max-w-32 truncate">{info.name}</span>
                <span className="tabular-nums text-muted">{info.daysLabel}</span>
            </Chip>
            <Sheet open={open} onClose={() => setOpen(false)} title="Switch exam">
                <div className="space-y-1">
                    {(targets ?? []).map((t) => (
                        <TargetRow key={t.id} target={t} active={t.id === target.id} onPick={pick} />
                    ))}
                </div>
                <div className="pt-3" onClick={() => setOpen(false)}>
                    <Button href="/exams" variant="secondary" icon="tune" className="w-full">
                        Manage exams
                    </Button>
                </div>
            </Sheet>
        </>
    );
}
