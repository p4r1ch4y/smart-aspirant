import { z } from '@/utils/zod';

export const PREFS_KEY = 'wellness.prefs';

export const NUDGE_KINDS = ['eye', 'hydrate-move', 'pomodoro-break', 'long-sitting', 'method-tip', 'sleep'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_PREFS = {
    enabled: true,
    kinds: { eye: true, 'hydrate-move': true, 'pomodoro-break': true, 'long-sitting': true, 'method-tip': true, sleep: true },
    quietStart: '23:30',
    quietEnd: '06:00',
    pausedDay: null as string | null,
};

const kindFlag = z.boolean().catch(true);

/** Every field falls back to its safe default, so a corrupt or partial stored value never breaks nudges. */
export const PrefsSchema = z
    .object({
        enabled: kindFlag,
        kinds: z
            .object({
                eye: kindFlag,
                'hydrate-move': kindFlag,
                'pomodoro-break': kindFlag,
                'long-sitting': kindFlag,
                'method-tip': kindFlag,
                sleep: kindFlag,
            })
            .catch({ ...DEFAULT_PREFS.kinds }),
        quietStart: z.string().regex(TIME_RE).catch(DEFAULT_PREFS.quietStart),
        quietEnd: z.string().regex(TIME_RE).catch(DEFAULT_PREFS.quietEnd),
        /** Local date key (YYYY-MM-DD) for which nudges are paused. */
        pausedDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().catch(null),
    })
    .catch(() => ({ ...DEFAULT_PREFS, kinds: { ...DEFAULT_PREFS.kinds } }));

export type WellnessPrefs = z.infer<typeof PrefsSchema>;

export function parsePrefs(raw: unknown): WellnessPrefs {
    return PrefsSchema.parse(raw ?? {});
}
