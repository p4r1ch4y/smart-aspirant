import type { Nudge, TipId } from './engine';
import type { NudgeKind } from './prefs';

export interface NudgeCopy {
    icon: string;
    title: string;
    body: string;
    /** Primary button label before any countdown. */
    primary: string;
    link?: { label: string; href: string };
}

export const EYE_COUNTDOWN_S = 20;

export const KIND_LABEL: Record<NudgeKind, { title: string; hint: string }> = {
    eye: { title: 'Eye breaks', hint: 'A 20 second look into the distance every 20 minutes of active time.' },
    'hydrate-move': { title: 'Water and stretch', hint: 'About once an hour of active time.' },
    'pomodoro-break': { title: 'Break after a focus session', hint: 'Shown when a focus timer finishes.' },
    'long-sitting': { title: 'Long sitting', hint: 'A short walk after 90 minutes without a break.' },
    'method-tip': { title: 'Study method tip', hint: 'At most one a day.' },
    sleep: { title: 'Sleep reminder', hint: 'Once after 11 pm. Not affected by quiet hours.' },
};

const TIPS: Record<TipId, NudgeCopy> = {
    pomodoro: {
        icon: 'timer',
        title: 'Try the Pomodoro method',
        body: 'Study for 25 minutes, then rest for 5. Short sprints are easier to start.',
        primary: 'Got it',
        link: { label: 'Learn more', href: '/study-techniques?tip=pomodoro' },
    },
    lozanov: {
        icon: 'music_note',
        title: 'A calm review, Lozanov style',
        body: 'After studying, reread your notes slowly with calm, low volume music. Some learners like it. Try it and keep it only if it suits you.',
        primary: 'Got it',
        link: { label: 'Learn more', href: '/study-techniques?tip=lozanov' },
    },
    'active-recall': {
        icon: 'quiz',
        title: 'Try active recall',
        body: 'Close the book and write what you remember. Then check what you missed.',
        primary: 'Got it',
        link: { label: 'Learn more', href: '/study-techniques?tip=active-recall' },
    },
    'spaced-repetition': {
        icon: 'calendar_month',
        title: 'Try spaced repetition',
        body: 'Revisit a topic after 1 day, 3 days, then a week. Small repeats add up.',
        primary: 'Got it',
        link: { label: 'Learn more', href: '/study-techniques?tip=spaced-repetition' },
    },
    feynman: {
        icon: 'psychology',
        title: 'Try the Feynman method',
        body: 'Explain a topic in simple words, as if to a friend. Gaps show up quickly.',
        primary: 'Got it',
        link: { label: 'Learn more', href: '/study-techniques?tip=feynman' },
    },
};

export function describeNudge(n: Nudge): NudgeCopy {
    switch (n.kind) {
        case 'eye':
            return {
                icon: 'visibility',
                title: 'Rest your eyes',
                body: `Look at something about 20 feet (6 m) away for ${EYE_COUNTDOWN_S} seconds. This is the common 20-20-20 eye-care guideline.`,
                primary: `Start ${EYE_COUNTDOWN_S}s`,
            };
        case 'hydrate-move':
            return {
                icon: 'water_drop',
                title: 'Water and stretch',
                body: 'Sip some water and stretch for a minute.',
                primary: 'Done',
            };
        case 'pomodoro-break':
            return n.longBreak
                ? {
                      icon: 'self_improvement',
                      title: 'Time for a longer break',
                      body: 'Four sessions done. Rest for 15 to 30 minutes before the next one.',
                      primary: 'Done',
                      link: { label: 'About Pomodoro', href: '/study-techniques?tip=pomodoro' },
                  }
                : {
                      icon: 'self_improvement',
                      title: 'Nice work, take 5',
                      body: 'Stand up, stretch and rest your eyes for about 5 minutes.',
                      primary: 'Done',
                      link: { label: 'About Pomodoro', href: '/study-techniques?tip=pomodoro' },
                  };
        case 'long-sitting':
            return {
                icon: 'directions_walk',
                title: 'Time for a short walk',
                body: 'You have been at it for a while. A few minutes on your feet helps.',
                primary: 'Done',
            };
        case 'method-tip':
            return TIPS[n.tipId ?? 'pomodoro'];
        case 'sleep':
            return {
                icon: 'bedtime',
                title: 'Sleep helps memory',
                body: 'Consider wrapping up for tonight.',
                primary: 'Done',
            };
    }
}
