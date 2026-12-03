/**
 * Recommended talks: skills that outlast the exam (speaking, presence, working with people).
 * Curated list from extra-habits-advices.md. Titles, channels and lengths were checked against
 * YouTube on 2026-12-03 (oEmbed and the watch page); every video allowed embedding then.
 * The "why" lines are our own words, based on each video's own description.
 */

export type TalkThemeId = 'speak' | 'presence' | 'people' | 'skills';

export interface TalkTheme {
    id: TalkThemeId;
    label: string;
    /** Material Symbols name. */
    icon: string;
    /** Decorative poster gradient. White text sits on a dark overlay, so contrast holds in both modes. */
    poster: string;
}

export const TALK_THEMES: readonly TalkTheme[] = [
    { id: 'speak', label: 'Speak clearly', icon: 'record_voice_over', poster: 'from-sky-600 to-indigo-800' },
    { id: 'presence', label: 'Confidence and presence', icon: 'self_improvement', poster: 'from-orange-600 to-rose-800' },
    { id: 'people', label: 'People and leadership', icon: 'groups', poster: 'from-emerald-600 to-teal-800' },
    { id: 'skills', label: 'A skill on the side', icon: 'code', poster: 'from-violet-600 to-fuchsia-800' },
];

export interface RecommendedTalk {
    /** Stable slug, stored in settings when a talk is marked as watched. */
    id: string;
    videoId: string;
    title: string;
    speaker: string;
    /** YouTube channel, shown when it differs from the speaker. */
    channel: string;
    lengthSeconds: number;
    theme: TalkThemeId;
    /** One or two sentences on why an aspirant might watch it. */
    why: string;
    /** Honest caveat, shown under the player. */
    note?: string;
    /** Curator's recommendation to follow this speaker. */
    moreFrom?: { label: string; url: string };
}

/** Suggested order: the first is short and practical, a good place to start. */
export const RECOMMENDED_TALKS: readonly RecommendedTalk[] = [
    {
        id: 'three-two-one-speaking',
        videoId: '5m-C5mwpmxU',
        title: 'The 3-2-1 speaking trick that forces you to stop rambling',
        speaker: 'Vinh Giang',
        channel: 'Vinh Giang',
        lengthSeconds: 328,
        theme: 'speak',
        why: 'A simple structure for answering on the spot without rambling. Try it on your next mock interview question.',
        moreFrom: { label: 'More from Vinh Giang', url: 'https://www.youtube.com/@askvinh' },
    },
    {
        id: 'speak-so-people-listen',
        videoId: 'eIho2S0ZahI',
        title: 'How to speak so that people want to listen',
        speaker: 'Julian Treasure',
        channel: 'TED',
        lengthSeconds: 598,
        theme: 'speak',
        why: 'Habits that make people stop listening, and vocal warm-ups that help them listen. Useful before any interview or presentation.',
    },
    {
        id: 'leaders-inspire-action',
        videoId: 'qp0HIF3SfI4',
        title: 'How great leaders inspire action',
        speaker: 'Simon Sinek',
        channel: 'TED',
        lengthSeconds: 1115,
        theme: 'people',
        why: 'The "start with why" idea. Knowing your own why carries you through hard weeks, and helps when someone asks why you chose this path.',
        moreFrom: { label: 'More from Simon Sinek', url: 'https://www.youtube.com/@SimonSinek' },
    },
    {
        id: 'body-language-shapes-you',
        videoId: 'Ks-_Mh1QhMc',
        title: 'Your body language may shape who you are',
        speaker: 'Amy Cuddy',
        channel: 'TED',
        lengthSeconds: 1263,
        theme: 'presence',
        why: 'How posture changes the way others see you, and maybe the way you see yourself.',
        note: 'TED notes that some findings in this talk are part of an ongoing research debate. Treat the posture idea as a calming pre-interview ritual, not settled science.',
    },
    {
        id: 'psychology-of-respect',
        videoId: 'KmOAznOQX-g',
        title: 'Secrets from psychology that make people respect you',
        speaker: 'Charisma on Command',
        channel: 'Charisma on Command',
        lengthSeconds: 694,
        theme: 'presence',
        why: 'The difference between the confidence you show and the confidence you feel, and how to build both.',
    },
    {
        id: 'three-secrets-respect',
        videoId: 'zobz7jepFtc',
        title: '3 secrets from psychology that make people respect you',
        speaker: 'Tony Robbins',
        channel: 'Tony Robbins',
        lengthSeconds: 693,
        theme: 'presence',
        why: 'Energy, focus and noticing patterns, framed as habits that make people take you seriously.',
    },
    {
        id: 'win-friends-summary',
        videoId: 'Xo2Q4PQqqWU',
        title: 'How to win friends and influence people (in 20 minutes)',
        speaker: 'Escaping Ordinary',
        channel: 'Escaping Ordinary',
        lengthSeconds: 1319,
        theme: 'people',
        why: "A short summary of Dale Carnegie's classic on getting along with people. The book goes much deeper if this clicks.",
    },
    {
        id: 'introvert-networking',
        videoId: 'Cj98mr_wUA0',
        title: "An introvert's guide to networking",
        speaker: 'Rick Turoczy',
        channel: 'TEDx Talks',
        lengthSeconds: 726,
        theme: 'people',
        why: 'Networking for people who find networking hard: notice people, and connect the ones who should meet.',
    },
    {
        id: 'learn-to-code',
        videoId: 'q-_ezD9Swz4',
        title: 'Learn to code like a genius and not waste time',
        speaker: 'The Coding Sloth',
        channel: 'The Coding Sloth',
        lengthSeconds: 580,
        theme: 'skills',
        why: 'A beginner roadmap for learning to code by making small projects. Worth it if you want a practical skill alongside your preparation.',
    },
];

export const WATCHED_SETTING_KEY = 'videos.watched';

export function themeOf(id: TalkThemeId): TalkTheme {
    return TALK_THEMES.find((t) => t.id === id) ?? TALK_THEMES[0];
}

/** "5 min", "21 min"; never "0 min". */
export function formatTalkLength(seconds: number): string {
    return `${Math.max(1, Math.round(seconds / 60))} min`;
}

/** Shortest and longest talk in whole minutes (each at least 1), or [0, 0] for an empty list. */
export function lengthRangeMinutes(talks: readonly RecommendedTalk[]): [number, number] {
    if (talks.length === 0) return [0, 0];
    const minutes = talks.map((t) => Math.max(1, Math.round(t.lengthSeconds / 60)));
    return [Math.min(...minutes), Math.max(...minutes)];
}

/** Settings can hold anything (imports, old versions). Keep only known talk ids, once each, in list order. */
export function sanitizeWatched(value: unknown, talks: readonly RecommendedTalk[] = RECOMMENDED_TALKS): string[] {
    if (!Array.isArray(value)) return [];
    const wanted = new Set(value.filter((v): v is string => typeof v === 'string'));
    return talks.filter((t) => wanted.has(t.id)).map((t) => t.id);
}

/** First talk in the suggested order that is not watched yet, or null when all are done. */
export function nextUnwatched(watched: readonly string[], talks: readonly RecommendedTalk[] = RECOMMENDED_TALKS): RecommendedTalk | null {
    const done = new Set(watched);
    return talks.find((t) => !done.has(t.id)) ?? null;
}
