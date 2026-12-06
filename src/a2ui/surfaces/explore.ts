/**
 * Explore surface (/explore): every feature of the app as a tile with a one-line benefit,
 * grouped by what the aspirant is trying to do. Phones reach Planner, Exams and Settings here
 * (the tab bar has no More button).
 *
 * The layout is fixed; groups and tiles come from the data model through template lists, so a
 * search only sends a new data model.
 */
import { filterSections, type NavSection } from '@/components/shell/navConfig';

export const EXPLORE_SURFACE_ID = 'explore';

/** Opens the app tour on top of Explore (Task 7). */
export const TOUR_HREF = '/explore?tour=1';

export interface ExploreFeature {
    id: string;
    title: string;
    /** What the user gets, in one line. */
    benefit: string;
    icon: string;
    tone: 'primary' | 'success' | 'warning' | 'neutral';
    /** In-app route; its path must be in ALLOWED_ROUTES. */
    href: string;
}

export interface ExploreGroup {
    id: string;
    title: string;
    features: ExploreFeature[];
}

/** Benefit-first copy. Every route here is also in navConfig, so nothing is reachable only from Explore. */
export const EXPLORE_GROUPS: readonly ExploreGroup[] = [
    {
        id: 'study',
        title: 'Study',
        features: [
            { id: 'focus', title: 'Focus timer', benefit: 'Time a session and log it in one tap', icon: 'timer', tone: 'primary', href: '/tracker' },
            { id: 'syllabus', title: 'Syllabus', benefit: 'Track every topic and see what is due for review', icon: 'menu_book', tone: 'primary', href: '/syllabus' },
            { id: 'study-techniques', title: 'Study techniques', benefit: 'Active recall, spacing and Pomodoro, in 2 minutes each', icon: 'lightbulb', tone: 'warning', href: '/study-techniques' },
        ],
    },
    {
        id: 'watch',
        title: 'Watch and read',
        features: [
            { id: 'videos', title: 'Videos', benefit: 'Hand-picked talks and the courses you follow', icon: 'smart_display', tone: 'primary', href: '/videos' },
            { id: 'resources', title: 'Free resources', benefit: 'NCERT, PIB, PRS and official papers, checked links only', icon: 'folder_open', tone: 'success', href: '/resources' },
            { id: 'saved', title: 'Saved', benefit: 'Your pinned links, notes and books in one place', icon: 'bookmarks', tone: 'neutral', href: '/library' },
        ],
    },
    {
        id: 'plan',
        title: 'Plan',
        features: [
            { id: 'planner', title: 'Planner', benefit: 'A weekly plan that adjusts when a day goes wrong', icon: 'event_note', tone: 'primary', href: '/adaptive-tracker' },
            { id: 'roadmap', title: 'Roadmap', benefit: 'See the whole syllabus as a map and pick a path', icon: 'map', tone: 'success', href: '/roadmap' },
            { id: 'exams', title: 'Exams and dates', benefit: 'Add exams, set dates, research any state PSC', icon: 'school', tone: 'warning', href: '/exams' },
        ],
    },
    {
        id: 'tools',
        title: 'Free tools and help',
        features: [
            { id: 'ai-tools', title: 'Study with AI', benefit: 'Open Gemini or NotebookLM with your topic ready', icon: 'auto_awesome', tone: 'primary', href: '/resources?category=ai-tools' },
            { id: 'intro', title: 'What can this app do?', benefit: 'A 20 second tour of everything here', icon: 'tour', tone: 'neutral', href: TOUR_HREF },
            { id: 'settings', title: 'Settings', benefit: 'Theme, text size, reminders, backup and AI key', icon: 'settings', tone: 'neutral', href: '/settings' },
            { id: 'disclaimer', title: 'About and disclaimer', benefit: 'A hobby project, not a government site', icon: 'info', tone: 'neutral', href: '/disclaimer' },
        ],
    },
];

const at = (path: string) => ({ '@path': path });

export function exploreComponents(): Record<string, unknown>[] {
    return [
        { id: 'root', component: 'Stack', gap: 'lg', children: { componentId: 'group', path: '/groups' } },
        { id: 'group', component: 'Stack', gap: 'sm', children: ['group_head', 'group_grid'] },
        { id: 'group_head', component: 'SectionHeader', title: at('title') },
        { id: 'group_grid', component: 'TileGrid', size: 'sm', children: { componentId: 'feature', path: 'features' } },
        {
            id: 'feature',
            component: 'FeatureTile',
            title: at('title'),
            description: at('benefit'),
            icon: at('icon'),
            tone: at('tone'),
            onPress: { event: { name: 'navigate', context: { href: at('href') } } },
        },
    ];
}

/** Groups narrowed by the search query (every word must match title, benefit or group name). */
export function filterExplore(query: string, groups: readonly ExploreGroup[] = EXPLORE_GROUPS): ExploreGroup[] {
    const asSections: NavSection[] = groups.map((g) => ({
        id: g.id,
        label: g.title,
        items: g.features.map((f) => ({ id: f.id, label: f.title, description: f.benefit, href: f.href, icon: f.icon })),
    }));
    const hits = filterSections(asSections, query);
    return hits.map((h) => {
        const g = groups.find((x) => x.id === h.id)!;
        const ids = new Set(h.items.map((i) => i.id));
        return { ...g, features: g.features.filter((f) => ids.has(f.id)) };
    });
}

export function exploreData(groups: readonly ExploreGroup[]): Record<string, unknown> {
    return {
        groups: groups.map((g) => ({
            title: g.title,
            features: g.features.map((f) => ({
                title: f.title,
                benefit: f.benefit,
                icon: f.icon,
                tone: f.tone,
                href: f.href,
            })),
        })),
    };
}
