'use client';

import { useMemo } from 'react';
import { Button, Card, CardHeader, FOCUS_RING, cx, useToast } from '@/design-kit/ui';
import { useSetting } from '@/db/hooks';
import { setSetting } from '@/db/repo';
import { toLocalDateKey } from '@/utils/date';
import { KIND_LABEL } from './content';
import { NUDGE_KINDS, PREFS_KEY, parsePrefs, type NudgeKind, type WellnessPrefs } from './prefs';

function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={cx('flex min-h-14 w-full items-center justify-between gap-3 rounded-control py-1 text-left', FOCUS_RING)}
        >
            <span className="min-w-0">
                <span className="block text-base text-text">{label}</span>
                {hint ? <span className="block text-sm text-muted">{hint}</span> : null}
            </span>
            <span
                aria-hidden="true"
                className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-border')}
            >
                <span
                    className={cx(
                        'absolute left-0.5 top-0.5 size-6 rounded-full transition-transform',
                        checked ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-surface',
                    )}
                />
            </span>
        </button>
    );
}

function TimeField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
    return (
        <div className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-semibold text-text">
                {label}
            </label>
            <input
                id={id}
                type="time"
                value={value}
                onChange={e => e.target.value && onChange(e.target.value)}
                className={cx(
                    'min-h-11 rounded-control border border-border bg-surface px-3 text-base text-text',
                    FOCUS_RING,
                )}
            />
        </div>
    );
}

/** Self-contained Settings section (id="wellness"). Preferences live in the 'wellness.prefs' setting. */
export function WellnessSettings() {
    const toast = useToast();
    const raw = useSetting<unknown>(PREFS_KEY, null);
    const prefs = useMemo(() => parsePrefs(raw), [raw]);
    const today = toLocalDateKey();
    const pausedToday = prefs.pausedDay === today;

    const save = (next: WellnessPrefs) => {
        setSetting(PREFS_KEY, next).catch(() => toast.show('Could not save wellness settings.', 'danger'));
    };
    const setKind = (k: NudgeKind, v: boolean) => save({ ...prefs, kinds: { ...prefs.kinds, [k]: v } });

    return (
        <Card id="wellness" className="scroll-mt-20">
            <CardHeader title="Study wellness" />
            <p className="mb-2 text-sm text-muted">
                Small, quiet reminders on screen while you study. They never block the page and make no sound.
            </p>
            <Switch checked={prefs.enabled} onChange={v => save({ ...prefs, enabled: v })} label="Wellness nudges" />
            <div className={cx('divide-y divide-border', !prefs.enabled && 'opacity-50')}>
                {NUDGE_KINDS.map(k => (
                    <div key={k} className={cx(!prefs.enabled && 'pointer-events-none')} aria-disabled={!prefs.enabled || undefined}>
                        <Switch
                            checked={prefs.kinds[k]}
                            onChange={v => setKind(k, v)}
                            label={KIND_LABEL[k].title}
                            hint={KIND_LABEL[k].hint}
                        />
                    </div>
                ))}
            </div>
            <fieldset className="mt-4">
                <legend className="mb-2 text-base font-semibold text-text">Quiet hours</legend>
                <p className="mb-2 text-sm text-muted">No nudges in this window, except the sleep reminder.</p>
                <div className="flex flex-wrap gap-4">
                    <TimeField id="wellness-quiet-start" label="From" value={prefs.quietStart} onChange={v => save({ ...prefs, quietStart: v })} />
                    <TimeField id="wellness-quiet-end" label="Until" value={prefs.quietEnd} onChange={v => save({ ...prefs, quietEnd: v })} />
                </div>
            </fieldset>
            <div className="mt-4">
                <Button
                    variant="secondary"
                    icon={pausedToday ? 'play_arrow' : 'pause'}
                    onClick={() => save({ ...prefs, pausedDay: pausedToday ? null : today })}
                >
                    {pausedToday ? 'Resume nudges' : 'Pause nudges for today'}
                </Button>
            </div>
        </Card>
    );
}
