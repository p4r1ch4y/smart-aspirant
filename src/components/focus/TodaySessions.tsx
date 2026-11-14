'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTargetPacks } from '@/components/syllabus/useTargetPacks';
import { Button, Card, CardHeader, EmptyState, IconButton, useToast } from '@/design-kit/ui';
import { deleteSession, logSession, useSessions, useTargets } from '@/db';
import type { StudySession } from '@/db/types';
import { flattenTopics } from '@/domain/exam/selectors';
import { toLocalDateKey } from '@/utils/date';
import { useNow } from './hooks';
import { formatMinutes } from './timer';

const UNDO_MS = 8000;

export function TodaySessions() {
    const toast = useToast();
    // Re-evaluated each minute so the list rolls over at midnight.
    const todayKey = toLocalDateKey(new Date(useNow(60_000)));
    const sessions = useSessions(todayKey, todayKey);
    const targets = useTargets();
    const packs = useTargetPacks(targets);
    const [undo, setUndo] = useState<StudySession | null>(null);
    const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (undoTimer.current) clearTimeout(undoTimer.current);
    }, []);

    const topicNames = useMemo(() => {
        const m = new Map<string, string>();
        for (const pack of packs.values()) for (const f of flattenTopics(pack)) m.set(`${pack.id}:${f.topic.id}`, f.topic.name);
        return m;
    }, [packs]);

    const title = (s: StudySession) =>
        (s.examId && s.topicId ? topicNames.get(`${s.examId}:${s.topicId}`) : undefined) || s.label || 'Study session';

    const total = (sessions ?? []).reduce((sum, s) => sum + s.minutes, 0);

    const remove = async (s: StudySession) => {
        try {
            await deleteSession(s.id);
        } catch (e) {
            toast.show(e instanceof Error ? e.message : 'Could not delete the session.', 'danger');
            return;
        }
        setUndo(s);
        toast.show('Session deleted. Use Undo below to bring it back.');
        if (undoTimer.current) clearTimeout(undoTimer.current);
        undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
    };

    const restore = async (s: StudySession) => {
        setUndo(null);
        try {
            await logSession({
                minutes: s.minutes, examId: s.examId, subjectId: s.subjectId, topicId: s.topicId,
                label: s.label, note: s.note, source: s.source, startedAt: s.startedAt,
            });
            toast.show('Session restored.', 'success');
        } catch (e) {
            toast.show(e instanceof Error ? e.message : 'Could not restore the session.', 'danger');
        }
    };

    return (
        <Card>
            <CardHeader title="Today" action={<span className="text-lg font-bold tabular-nums">{formatMinutes(total)}</span>} />
            {undo ? (
                <div role="status" className="mb-3 flex min-h-11 items-center justify-between gap-3 rounded-control bg-surface-2 px-3">
                    <span className="text-sm">Deleted {formatMinutes(undo.minutes)} of {title(undo)}.</span>
                    <Button variant="ghost" onClick={() => void restore(undo)}>Undo</Button>
                </div>
            ) : null}
            {sessions && sessions.length === 0 ? (
                <EmptyState icon="timer" message="No study time logged today. Start the timer or log time manually." />
            ) : (
                <ul className="divide-y divide-border">
                    {[...(sessions ?? [])].reverse().map(s => (
                        <li key={s.id} className="flex min-h-14 items-center gap-3 py-1">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-base font-medium">{title(s)}</p>
                                <p className="text-sm text-muted">
                                    {new Date(s.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                                    {' / '}
                                    {formatMinutes(s.minutes)}
                                    {s.source === 'manual' ? ' / manual' : ''}
                                </p>
                            </div>
                            <IconButton icon="delete" aria-label={`Delete ${title(s)}, ${formatMinutes(s.minutes)}`} onClick={() => void remove(s)} />
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}
