/**
 * Home surface (/dashboard): layout builder and data-model builder. Both are pure so every
 * state is unit tested without React.
 *
 * Phone order, agreed with the user: Continue (docked above the tab bar), Your toolkit,
 * Pinned resources, Today (stats and plan), then a small "What can this app do?" tile. The layout only changes with `HomeLayoutKey`;
 * everything else flows through the data model.
 */
import type { Resource } from '@/data/resources';
import { KIND_ICON } from '@/components/quicklinks/ResourceRow';
import { TOUR_HREF } from './explore';
import { ARRANGEABLE_SECTIONS, DEFAULT_TOOLKIT_IDS, TOOLKIT_CANDIDATES, type ArrangeableSection } from './arrangement';

export const HOME_SURFACE_ID = 'home';

export type ContinueKind = 'loading' | 'no-target' | 'task' | 'review' | 'continue' | 'idle';

export interface HomeLayoutKey {
    continueKind: ContinueKind;
    hasTargets: boolean;
    /** Whether the resources section shows the user's pins or popular picks. */
    resources: 'pinned' | 'popular' | 'none';
    hasPlan: boolean;
    hasCountdown: boolean;
}

type Comp = Record<string, unknown>;
const ev = (name: string, context: Record<string, unknown> = {}) => ({ event: { name, context } });
const nav = (href: string) => ev('navigate', { href });
const at = (path: string) => ({ '@path': path });

/** Short tile copy for the default four; other features use their Explore benefit line. */
const TOOLKIT_COPY: Record<string, string> = {
    'study-techniques': 'Active recall, spacing, Pomodoro',
    videos: 'Talks and your courses',
    roadmap: 'Your syllabus as a map',
    saved: 'Pinned links and notes',
};

export interface ToolkitTile {
    id: string;
    featureId: string;
    title: string;
    description: string;
    icon: string;
    tone: string;
    href: string;
}

/** Toolkit tiles for the given feature ids, in order; unknown ids are skipped. */
export function toolkitTiles(featureIds: readonly string[] = DEFAULT_TOOLKIT_IDS): ToolkitTile[] {
    return featureIds.flatMap((fid) => {
        const f = TOOLKIT_CANDIDATES.find((c) => c.id === fid);
        return f
            ? [{ id: `tool_${f.id.replace(/[^a-z0-9]/g, '_')}`, featureId: f.id, title: f.title, description: TOOLKIT_COPY[f.id] ?? f.benefit, icon: f.icon, tone: f.tone, href: f.href }]
            : [];
    });
}

/** The four features the user asked to keep one tap away (the default toolkit). */
export const TOOLKIT = toolkitTiles();

/** Optional order and toolkit chosen by the AI personalisation (already sanitised). */
export interface HomeArrangementInput {
    sections: readonly ArrangeableSection[];
    toolkit: readonly string[];
}

function continueAction(kind: ContinueKind): Comp['onPress'] {
    switch (kind) {
        case 'no-target':
            return nav('/welcome');
        case 'task':
            return ev('startTask', { taskId: at('/next/taskId'), examId: at('/next/examId'), topicId: at('/next/topicId') });
        case 'review':
            return ev('startFocus', { preset: '25', examId: at('/next/examId'), topicId: at('/next/topicId') });
        case 'continue':
            return ev('startFocus', { examId: at('/next/examId'), topicId: at('/next/topicId') });
        default:
            return ev('startFocus', { preset: '25' });
    }
}

export function homeComponents(key: HomeLayoutKey, arrangement?: HomeArrangementInput | null): Comp[] {
    const tiles = toolkitTiles(arrangement?.toolkit ?? DEFAULT_TOOLKIT_IDS);
    const sections: string[] = ['continue', 'toolkit_head', 'toolkit'];
    const comps: Comp[] = [];

    comps.push({
        id: 'continue',
        component: 'ContinueCard',
        placement: 'dock',
        eyebrow: at('/next/eyebrow'),
        title: at('/next/title'),
        subtitle: at('/next/subtitle'),
        meta: at('/next/meta'),
        icon: key.continueKind === 'no-target' ? 'flag' : key.continueKind === 'task' ? 'checklist' : key.continueKind === 'review' ? 'event_repeat' : 'timer',
        buttonLabel: at('/next/button'),
        onPress: continueAction(key.continueKind),
    });

    comps.push({ id: 'toolkit_head', component: 'SectionHeader', title: 'Your toolkit', actionLabel: 'Explore all', onAction: nav('/explore') });
    comps.push({ id: 'toolkit', component: 'TileGrid', size: 'sm', children: tiles.map((t) => t.id) });
    for (const t of tiles) {
        comps.push({
            id: t.id,
            component: 'FeatureTile',
            title: t.title,
            description: t.description,
            icon: t.icon,
            tone: t.tone,
            ...(t.featureId === 'saved' ? { badge: at('/savedBadge') } : {}),
            onPress: nav(t.href),
        });
    }

    if (key.resources !== 'none') {
        sections.push('res_head', 'res_list');
        comps.push({
            id: 'res_head',
            component: 'SectionHeader',
            title: key.resources === 'pinned' ? 'Your pinned links' : 'Popular free resources',
            description: key.resources === 'pinned' ? undefined : 'Tap the bookmark to pin one here',
            actionLabel: 'All resources',
            onAction: nav('/resources'),
        });
        comps.push({ id: 'res_list', component: 'TileGrid', size: 'lg', children: { componentId: 'res_item', path: '/resources' } });
        comps.push({
            id: 'res_item',
            component: 'ResourceTile',
            title: at('title'),
            subtitle: at('subtitle'),
            icon: at('icon'),
            pinned: at('pinned'),
            onPress: ev('openResource', { id: at('id') }),
            onTogglePin: ev('togglePin', { id: at('id') }),
        });
    }

    sections.push('today_head', 'stats');
    comps.push({
        id: 'today_head',
        component: 'SectionHeader',
        title: 'Today',
        description: key.hasPlan ? at('/plan/summary') : undefined,
        actionLabel: key.hasPlan ? 'Open planner' : 'Plan my day',
        onAction: nav('/adaptive-tracker'),
    });
    const stats = ['stat_minutes', 'stat_streak', ...(key.hasCountdown ? ['stat_exam'] : [])];
    comps.push({ id: 'stats', component: 'TileGrid', size: 'sm', children: stats });
    comps.push({ id: 'stat_minutes', component: 'StatChip', label: 'Studied today', value: at('/stats/minutes'), icon: 'schedule', tone: 'primary' });
    comps.push({ id: 'stat_streak', component: 'StatChip', label: 'Day streak', value: at('/stats/streak'), icon: 'local_fire_department', tone: 'warning' });
    if (key.hasCountdown) {
        comps.push({ id: 'stat_exam', component: 'StatChip', label: at('/stats/examLabel'), value: at('/stats/examDays'), icon: 'event', tone: 'success' });
    }

    // Last: a short way back to the tour for anyone who wants to know what else is here.
    comps.push({
        id: 'about',
        component: 'FeatureTile',
        title: 'What can this app do?',
        description: 'A 20 second tour of everything here',
        icon: 'tour',
        tone: 'neutral',
        onPress: nav(TOUR_HREF),
    });

    // Each header sits close to its own content; sections are further apart.
    const groups: string[] = [];
    for (const [id, head, body] of [
        ['sec_toolkit', 'toolkit_head', 'toolkit'],
        ['sec_res', 'res_head', 'res_list'],
        ['sec_today', 'today_head', 'stats'],
    ] as const) {
        if (!sections.includes(head)) continue;
        comps.push({ id, component: 'Stack', gap: 'sm', children: [head, body] });
        groups.push(id);
    }
    // From 1024 px: Continue and the toolkit on the left; links, today and the tour on the right.
    // Below 1024 px the columns stack, which gives the agreed phone order.
    comps.unshift({
        id: 'root',
        component: 'SplitLayout',
        main: ['continue', 'sec_toolkit'],
        side: sideOrder(arrangement?.sections ?? ARRANGEABLE_SECTIONS, [...groups.filter((g) => g !== 'sec_toolkit'), 'about']),
    });
    // Strip undefined values so the payload stays valid JSON for the validator.
    return comps.map((c) => Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)));
}

/** Present side sections in the requested order; anything not mentioned keeps its default place at the end. */
function sideOrder(order: readonly string[], present: readonly string[]): string[] {
    const first = order.filter((id) => present.includes(id));
    return [...first, ...present.filter((id) => !first.includes(id))];
}

// ---------- data model ----------

export interface NextTaskInput {
    id: string;
    title: string;
    subject: string;
    durationMinutes: number;
    /** Set when the task is linked to a syllabus topic. */
    examId?: string | null;
    topicId?: string | null;
}

export interface SuggestionInput {
    kind: 'review' | 'continue';
    examId: string;
    topicId: string;
    topicName: string;
    subjectName: string;
    examShortName: string;
}

export interface CountdownInput {
    examShortName: string;
    stageShortName: string;
    days: number;
}

export interface HomeInput {
    loading: boolean;
    hasTargets: boolean;
    task: NextTaskInput | null;
    suggestion: SuggestionInput | null;
    todayMinutes: number | undefined;
    streak: number | undefined;
    countdown: CountdownInput | null;
    plan: { done: number; total: number } | null;
    pinned: readonly Resource[];
    popular: readonly Resource[];
    pinnedIds: readonly string[];
}

export function formatMinutesShort(m: number): string {
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
}

export function continueKindOf(input: Pick<HomeInput, 'loading' | 'hasTargets' | 'task' | 'suggestion'>): ContinueKind {
    if (input.loading) return 'loading';
    if (input.task) return 'task';
    if (!input.hasTargets) return 'no-target';
    if (input.suggestion) return input.suggestion.kind;
    return 'idle';
}

export function homeLayoutKey(input: HomeInput): HomeLayoutKey {
    return {
        continueKind: continueKindOf(input),
        hasTargets: input.hasTargets,
        resources: input.pinned.length ? 'pinned' : input.popular.length ? 'popular' : 'none',
        hasPlan: input.plan !== null && input.plan.total > 0,
        hasCountdown: input.countdown !== null,
    };
}

function nextData(kind: ContinueKind, input: HomeInput): Record<string, unknown> | undefined {
    const s = input.suggestion;
    switch (kind) {
        case 'loading':
            return undefined;
        case 'no-target':
            return { eyebrow: 'Get started', title: 'Pick your exams', subtitle: 'Countdowns, syllabus and a plan follow from this', button: 'Choose my exams' };
        case 'task': {
            const t = input.task!;
            return { eyebrow: 'Next in your plan', title: t.title, subtitle: t.subject, meta: formatMinutesShort(t.durationMinutes), button: 'Start', taskId: t.id, ...(t.examId && t.topicId ? { examId: t.examId, topicId: t.topicId } : {}) };
        }
        case 'review':
            return { eyebrow: 'Spaced review due', title: s!.topicName, subtitle: `${s!.examShortName} - ${s!.subjectName}`, meta: '25 min', button: 'Start 25 min review', examId: s!.examId, topicId: s!.topicId };
        case 'continue':
            return { eyebrow: 'Pick up where you left off', title: s!.topicName, subtitle: `${s!.examShortName} - ${s!.subjectName}`, button: 'Focus on this', examId: s!.examId, topicId: s!.topicId };
        case 'idle':
            return { eyebrow: 'Ready when you are', title: 'Start a focus session', subtitle: 'Pick any topic on the next screen', meta: '25 min', button: 'Start 25 min' };
    }
}

export function homeData(input: HomeInput): Record<string, unknown> {
    const kind = continueKindOf(input);
    const pinnedSet = new Set(input.pinnedIds);
    const list = input.pinned.length ? input.pinned : input.popular;
    const data: Record<string, unknown> = {
        savedBadge: input.pinnedIds.length ? String(input.pinnedIds.length) : '',
        resources: list.map((r) => ({
            id: r.id,
            title: r.title,
            subtitle: r.publisher,
            icon: KIND_ICON[r.kind] ?? 'link',
            pinned: pinnedSet.has(r.id),
        })),
        stats: {
            ...(input.todayMinutes !== undefined ? { minutes: formatMinutesShort(input.todayMinutes) } : {}),
            ...(input.streak !== undefined ? { streak: input.streak === 1 ? '1 day' : `${input.streak} days` } : {}),
            ...(input.countdown
                ? {
                    examLabel: `${input.countdown.examShortName} ${input.countdown.stageShortName}`.trim(),
                    examDays: input.countdown.days === 0 ? 'Today' : input.countdown.days === 1 ? '1 day' : `${input.countdown.days} days`,
                }
                : {}),
        },
    };
    const next = nextData(kind, input);
    if (next) data.next = next;
    if (input.plan && input.plan.total > 0) data.plan = { summary: `${input.plan.done} of ${input.plan.total} planned tasks done` };
    return data;
}
