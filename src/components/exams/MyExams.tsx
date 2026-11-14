'use client';

import { useActiveTarget, useTargets } from '@/db';
import { Card, EmptyState } from '@/design-kit/ui';
import { TargetCard } from './TargetCard';
import { Skeleton } from './ui';

export function MyExams() {
    const targets = useTargets();
    const { target: activeTarget } = useActiveTarget();

    return (
        <section aria-labelledby="my-exams-h" className="space-y-3">
            <h2 id="my-exams-h" className="text-2xl font-bold text-text">My exams</h2>
            {targets === undefined ? (
                <div className="space-y-3">
                    <Card><Skeleton className="h-24 w-full" /></Card>
                    <Card><Skeleton className="h-24 w-full" /></Card>
                </div>
            ) : targets.length === 0 ? (
                <Card>
                    <EmptyState icon="school" message="You have not added an exam yet. Pick one from the list below." />
                </Card>
            ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                    {targets.map(t => (
                        <TargetCard key={t.id} target={t} orderedIds={targets.map(x => x.id)} active={t.id === activeTarget?.id} />
                    ))}
                </div>
            )}
        </section>
    );
}

