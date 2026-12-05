/**
 * First-run tour: what this companion does, in four slides (about 20 seconds). Shown once on
 * Home for a new user, and any time from Explore ("What can this app do?" opens /explore?tour=1).
 * Every claim names a feature that exists in the app today.
 */
export const INTRO_SURFACE_ID = 'intro';
export const INTRO_SEEN_SETTING = 'intro.seen';
export const INTRO_DONE_ACTION = 'introDone';

export const INTRO_SLIDES = [
    {
        id: 'slide_companion',
        icon: 'school',
        tone: 'primary',
        title: 'A companion, not another course',
        body: 'Open it for a minute between books and lectures. It keeps your next step, timer and best free links in one place.',
        points: ['No account needed', 'Your data stays on this device unless you turn on sync'],
    },
    {
        id: 'slide_plan',
        icon: 'event_note',
        tone: 'success',
        title: 'Know what to study next',
        body: 'Pick your exams once. The app tracks the syllabus and tells you what is due.',
        points: ['Topic by topic syllabus progress', 'Spaced review when a topic is due', 'A weekly plan and exam countdowns'],
    },
    {
        id: 'slide_focus',
        icon: 'timer',
        tone: 'warning',
        title: 'Focus, then it counts',
        body: 'Start a timed session in one tap. Every session adds to your daily total and streak.',
        points: ['25, 50 or 90 minute sessions', 'Study techniques that take 2 minutes to learn'],
    },
    {
        id: 'slide_learn',
        icon: 'menu_book',
        tone: 'primary',
        title: 'Learn from the best free sources',
        body: 'We link to what already works instead of rebuilding it.',
        points: ['Checked links: NCERT, PIB, SWAYAM and more', 'Recommended talks and your own courses', 'Open Gemini or NotebookLM with your topic ready'],
    },
] as const;

export function introComponents(hasTargets: boolean): Record<string, unknown>[] {
    return [
        {
            id: 'root',
            component: 'IntroCarousel',
            children: INTRO_SLIDES.map((s) => s.id),
            finishLabel: hasTargets ? 'Start studying' : 'Pick your exam',
            onFinish: { event: { name: INTRO_DONE_ACTION, context: { next: hasTargets ? 'home' : 'pick-exam' } } },
        },
        ...INTRO_SLIDES.map((s) => ({
            id: s.id,
            component: 'IntroSlide',
            icon: s.icon,
            tone: s.tone,
            title: s.title,
            body: s.body,
            points: [...s.points],
        })),
    ];
}

/** Whether Home should open the tour by itself: only for a new user who has not seen or skipped it. */
export function shouldAutoOpenIntro(seen: boolean | undefined, hasTargets: boolean | undefined): boolean {
    return seen === false && hasTargets === false;
}
