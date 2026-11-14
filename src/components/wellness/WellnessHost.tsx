'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Button, Card, FOCUS_RING, Icon, ProgressRing, cx } from '@/design-kit/ui';
import { useSetting } from '@/db/hooks';
import { EYE_COUNTDOWN_S, describeNudge } from './content';
import type { Nudge } from './engine';
import { PREFS_KEY, parsePrefs } from './prefs';
import { useWellness, type NudgeAction } from './useWellness';

const AUTO_HIDE_MS = 45_000;

type EyePhase = 'idle' | 'running' | 'done';

/**
 * Gentle study nudges. Never modal, never takes focus, no sound. The wrapper is always mounted so
 * the polite live region reliably announces a card that appears inside it.
 */
export function WellnessHost() {
    const raw = useSetting<unknown>(PREFS_KEY, null);
    const prefs = useMemo(() => (raw === undefined ? null : parsePrefs(raw)), [raw]);
    const { nudge, resolve } = useWellness(prefs);
    return (
        <div
            role="status"
            aria-live="polite"
            className={cx(
                'pointer-events-none fixed z-[55] flex justify-end',
                'inset-x-3 bottom-[calc(var(--bottom-nav-h,0px)+env(safe-area-inset-bottom,0px)+12px)]',
                'sm:inset-x-auto sm:right-4 sm:w-[360px]',
            )}
        >
            {nudge ? <NudgeCard key={nudge.kind + (nudge.tipId ?? '')} nudge={nudge} onResolve={resolve} /> : null}
        </div>
    );
}

function NudgeCard({ nudge, onResolve }: { nudge: Nudge; onResolve: (a: NudgeAction) => void }) {
    const copy = describeNudge(nudge);
    const isEye = nudge.kind === 'eye';
    const [phase, setPhase] = useState<EyePhase>('idle');
    const [secondsLeft, setSecondsLeft] = useState(EYE_COUNTDOWN_S);
    const [touch, setTouch] = useState(0);
    const startedAt = useRef(0);

    // 20 second guided countdown, timestamp based so a throttled timer cannot stretch it.
    useEffect(() => {
        if (phase !== 'running') return;
        const id = setInterval(() => {
            const left = Math.max(0, EYE_COUNTDOWN_S - (Date.now() - startedAt.current) / 1000);
            setSecondsLeft(Math.ceil(left));
            if (left <= 0) setPhase('done');
        }, 250);
        return () => clearInterval(id);
    }, [phase]);

    // Untouched for 45 s counts as snoozed. Any touch or focus restarts the wait; a running countdown pauses it.
    useEffect(() => {
        if (phase === 'running') return;
        const id = setTimeout(() => onResolve('timeout'), AUTO_HIDE_MS);
        return () => clearTimeout(id);
    }, [touch, phase, onResolve]);

    const bump = () => setTouch(t => t + 1);
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            onResolve('done');
        }
    };
    const start = () => {
        startedAt.current = Date.now();
        setSecondsLeft(EYE_COUNTDOWN_S);
        setPhase('running');
    };
    const linkClass = cx(
        'inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-muted underline-offset-2',
        'hover:text-text hover:underline',
        FOCUS_RING,
    );

    return (
        <Card
            className="pointer-events-auto w-full max-w-[360px] p-4 shadow-float motion-safe:animate-toast-in sm:p-4"
            onKeyDown={onKeyDown}
            onPointerDown={bump}
            onPointerEnter={bump}
            onFocus={bump}
        >
            <div className="flex items-start gap-3">
                {isEye && phase !== 'idle' ? (
                    <ProgressRing
                        value={phase === 'done' ? 100 : ((EYE_COUNTDOWN_S - secondsLeft) / EYE_COUNTDOWN_S) * 100}
                        label="Eye break countdown"
                        size={48}
                        stroke={5}
                    >
                        {phase === 'done' ? <Icon name="check" className="text-xl text-success" /> : secondsLeft}
                    </ProgressRing>
                ) : (
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-surface-2 text-primary">
                        <Icon name={copy.icon} className="text-2xl" />
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <p className="text-base font-bold leading-6 text-text">{copy.title}</p>
                    <p className="text-sm leading-5 text-muted">
                        {isEye && phase === 'running'
                            ? 'Keep looking into the distance.'
                            : isEye && phase === 'done'
                              ? 'All done. Your eyes thank you.'
                              : copy.body}
                    </p>
                </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                {isEye && phase === 'running' ? null : (
                    <Button
                        icon={isEye && phase === 'idle' ? 'timer' : 'check'}
                        onClick={isEye && phase === 'idle' ? start : () => onResolve('done')}
                    >
                        {isEye && phase === 'done' ? 'Done' : copy.primary}
                    </Button>
                )}
                <Button variant="ghost" onClick={() => onResolve('snooze')}>
                    Snooze 30 min
                </Button>
                {copy.link ? (
                    <Link href={copy.link.href} className={linkClass} onClick={() => onResolve('done')}>
                        {copy.link.label}
                    </Link>
                ) : null}
                <Link href="/settings#wellness" className={linkClass}>
                    Settings
                </Link>
            </div>
        </Card>
    );
}
