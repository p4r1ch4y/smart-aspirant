'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTargetPacks } from '@/components/syllabus/useTargetPacks';
import { Button, Card, Segmented, useToast } from '@/design-kit/ui';
import { logSession, setTopicStatus, useActiveTarget, useTargets, useTodayMinutes, useTopicProgress } from '@/db';
import { flattenTopics } from '@/domain/exam/selectors';
import { useWakeLock } from './hooks';
import { LiveTimer } from './LiveTimer';
import { ManualLog } from './ManualLog';
import { EMPTY_PICKER, resolveTopicParam, type PickerValue } from './picker';
import { StudyPicker } from './StudyPicker';
import { FIELD, LABEL } from './styles';
import {
    elapsedMs, formatMinutes, isPaused, parseMinutesInput, pauseTimer,
    resumeTimer, sessionMinutes, startTimer, type TimerMode,
} from './timer';
import { TodaySessions } from './TodaySessions';
import { useTimerState, writeTimer } from './timerStore';

type Preset = '25' | '50' | '90' | 'custom' | 'free';

const PRESETS = [
    { value: '25', label: '25 min' },
    { value: '50', label: '50 min' },
    { value: '90', label: '90 min' },
    { value: 'custom', label: 'Custom' },
    { value: 'free', label: 'Free' },
] as const;

const NOTE_KEY = 'focus-note:';

function readNote(startedAt: number): string {
    try {
        return sessionStorage.getItem(NOTE_KEY + startedAt) ?? '';
    } catch {
        return '';
    }
}

function writeNote(startedAt: number, value: string): void {
    try {
        if (value) sessionStorage.setItem(NOTE_KEY + startedAt, value);
        else sessionStorage.removeItem(NOTE_KEY + startedAt);
    } catch {
        // storage unavailable: the draft just will not survive a reload
    }
}

function clearNote(startedAt: number): void {
    writeNote(startedAt, '');
}

export function FocusScreen() {
    const toast = useToast();
    const params = useSearchParams();
    const examParam = params.get('exam');
    const topicParam = params.get('topic');
    const presetParam = params.get('preset');
    const initialPreset: Preset =
        presetParam === '25' || presetParam === '50' || presetParam === '90' || presetParam === 'free' ? presetParam : '25';

    const { target: activeTarget } = useActiveTarget();
    const targets = useTargets();
    const packs = useTargetPacks(targets);
    const todayMinutes = useTodayMinutes();

    const timer = useTimerState();
    const active = timer !== null;
    const paused = timer ? isPaused(timer) : false;
    const running = active && !paused;
    useWakeLock(running);

    const [touched, setTouched] = useState<PickerValue | null>(null);
    const [note, setNote] = useState('');
    const [preset, setPreset] = useState<Preset>(initialPreset);
    const [customMin, setCustomMin] = useState('30');
    const [customError, setCustomError] = useState('');
    const [busy, setBusy] = useState(false);
    const [discardArmed, setDiscardArmed] = useState(false);

    // Initial selection: ?exam=&topic= if given, else the active exam. The user's edits win.
    const initial = useMemo<PickerValue>(() => {
        const isTarget = examParam !== null && (targets ?? []).some(t => t.examId === examParam);
        const examId = isTarget ? examParam : (activeTarget?.examId ?? null);
        const pack = examId ? packs.get(examId) : undefined;
        const hit = pack ? resolveTopicParam(flattenTopics(pack), topicParam) : null;
        return { ...EMPTY_PICKER, examId, subjectId: hit?.subjectId ?? null, topicId: hit?.topicId ?? null };
    }, [examParam, topicParam, packs, targets, activeTarget]);
    const picker: PickerValue = timer ? timer.ctx : (touched ?? initial);
    const topicProgress = useTopicProgress(picker.examId);

    // The session note draft survives a reload, keyed by the running timer's start timestamp.
    // Restored during render when the running timer changes (React's "adjust state when a prop
    // changes" pattern), so there is no extra render from setting state inside an effect.
    const startedAt = timer?.startedAt ?? null;
    const [noteFor, setNoteFor] = useState<number | null>(null);
    if (startedAt !== noteFor) {
        setNoteFor(startedAt);
        if (startedAt !== null) {
            const saved = readNote(startedAt);
            if (saved) setNote(saved);
        }
    }
    const changeNote = (value: string) => {
        setNote(value);
        if (startedAt !== null) writeNote(startedAt, value);
    };

    const start = () => {
        const mode: TimerMode = preset === 'free' ? 'free' : 'countdown';
        let target: number | null = null;
        if (preset === 'custom') {
            target = parseMinutesInput(customMin);
            if (target === null) {
                setCustomError('Enter whole minutes from 1 to 720.');
                return;
            }
        } else if (preset !== 'free') {
            target = Number(preset);
        }
        setCustomError('');
        setDiscardArmed(false);
        const startedNow = Date.now();
        writeNote(startedNow, note);
        writeTimer(startTimer(startedNow, mode, target, picker));
    };

    const pause = () => timer && writeTimer(pauseTimer(timer, Date.now()));
    const resume = () => timer && writeTimer(resumeTimer(timer, Date.now()));

    const finish = async () => {
        if (!timer || busy) return;
        const minutes = sessionMinutes(elapsedMs(timer, Date.now()));
        setBusy(true);
        try {
            await logSession({
                minutes,
                examId: timer.ctx.examId,
                subjectId: timer.ctx.subjectId,
                topicId: timer.ctx.topicId,
                label: timer.ctx.label,
                note,
                source: 'timer',
                startedAt: timer.startedAt,
            });
            if (timer.ctx.examId && timer.ctx.topicId) {
                const current = topicProgress?.get(timer.ctx.topicId)?.status;
                if (!current || current === 'not-started') {
                    await setTopicStatus(timer.ctx.examId, timer.ctx.topicId, 'in-progress').catch(() => {});
                }
            }
            writeTimer(null);
            clearNote(timer.startedAt);
            setNote('');
            setTouched(null);
            toast.show(`Session logged: ${formatMinutes(minutes)}.`, 'success');
        } catch (e) {
            toast.show(e instanceof Error ? e.message : 'Could not log the session. The timer is still running.', 'danger');
        } finally {
            setBusy(false);
        }
    };

    const discard = () => {
        if (!discardArmed) {
            setDiscardArmed(true);
            return;
        }
        if (timer) clearNote(timer.startedAt);
        setNote('');
        writeTimer(null);
        setDiscardArmed(false);
        toast.show('Timer discarded. Nothing was logged.');
    };

    const idleSeconds = (preset === 'free' ? 0 : (preset === 'custom' ? (parseMinutesInput(customMin) ?? 0) : Number(preset))) * 60;

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <h1 className="text-3xl font-extrabold lg:text-4xl">Focus</h1>
                <p className="text-sm text-muted">
                    Today: <strong className="tabular-nums text-text">{formatMinutes(todayMinutes ?? 0)}</strong>
                </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                    <Card className="space-y-5">
                        <LiveTimer timer={timer} idleSeconds={idleSeconds} />

                        {!active ? (
                            <div className="space-y-3">
                                <div className="overflow-x-auto">
                                    <Segmented aria-label="Timer length" value={preset} onChange={setPreset} options={PRESETS} className="min-w-full" />
                                </div>
                                {preset === 'custom' ? (
                                    <div>
                                        <label htmlFor="focus-custom" className={LABEL}>Minutes (1 to 720)</label>
                                        <input
                                            id="focus-custom"
                                            className={FIELD}
                                            inputMode="numeric"
                                            value={customMin}
                                            onChange={e => setCustomMin(e.target.value)}
                                            aria-invalid={customError ? true : undefined}
                                        />
                                        {customError ? <p role="alert" className="mt-1 text-sm text-danger">{customError}</p> : null}
                                    </div>
                                ) : null}
                                {preset === 'free' ? <p className="text-sm text-muted">Free mode counts up until you finish.</p> : null}
                            </div>
                        ) : null}

                        <div className="flex flex-wrap justify-center gap-3">
                            {!active ? (
                                <Button size="lg" icon="play_arrow" onClick={start}>Start</Button>
                            ) : (
                                <>
                                    {paused ? (
                                        <Button size="lg" icon="play_arrow" onClick={resume}>Resume</Button>
                                    ) : (
                                        <Button size="lg" variant="secondary" icon="pause" onClick={pause}>Pause</Button>
                                    )}
                                    <Button size="lg" icon="stop" loading={busy} onClick={() => void finish()}>Finish</Button>
                                    <Button size="lg" variant="ghost" onClick={discard}>
                                        {discardArmed ? 'Tap again to discard' : 'Discard'}
                                    </Button>
                                </>
                            )}
                        </div>
                    </Card>

                    <Card className="space-y-3">
                        <h2 className="text-xl font-bold leading-7">What are you studying?</h2>
                        <StudyPicker value={picker} onChange={setTouched} disabled={active} />
                        <div>
                            <label htmlFor="focus-note" className={LABEL}>Note (optional)</label>
                            <input id="focus-note" className={FIELD} value={note} maxLength={300} onChange={e => changeNote(e.target.value)} />
                        </div>
                    </Card>
                </div>

                <div className="space-y-5">
                    <TodaySessions />
                    <ManualLog initial={initial} />
                </div>
            </div>
        </div>
    );
}
