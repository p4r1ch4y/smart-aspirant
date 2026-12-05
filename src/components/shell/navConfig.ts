/** Single source of truth for app navigation, page titles and small pure helpers used by the shell. */

export interface NavItem {
    id: string;
    label: string;
    href: string;
    /** Material Symbols name. */
    icon: string;
    /** One short line shown under the label where there is room (More sheet). */
    description?: string;
    /** Extra route prefixes that also mark this item active. */
    also?: readonly string[];
}

export interface NavSection {
    id: string;
    label: string;
    items: readonly NavItem[];
}

/**
 * The five destinations an aspirant needs in a one-minute visit, in thumb order on the phone
 * tab bar: Today, Syllabus, Focus (centre, emphasised), Explore, Saved. The rail and sidebar
 * show the same five first.
 */
export const PRIMARY_ITEMS: readonly NavItem[] = [
    { id: 'today', label: 'Today', href: '/dashboard', icon: 'today', description: 'Your next step and toolkit' },
    { id: 'syllabus', label: 'Syllabus', href: '/syllabus', icon: 'menu_book', description: 'Topics and progress' },
    { id: 'focus', label: 'Focus', href: '/tracker', icon: 'timer', description: 'Timer and study log' },
    { id: 'explore', label: 'Explore', href: '/explore', icon: 'explore', description: 'Everything this app offers' },
    { id: 'saved', label: 'Saved', href: '/library', icon: 'bookmarks', description: 'Your notes and saved links' },
];

/** The centre tab, drawn larger on phones. */
export const EMPHASISED_TAB_ID = 'focus';

/**
 * Everything that is not a primary destination, grouped by what the user is trying to do.
 * Explore lists all of these on phones; the rail's More sheet and the sidebar list them too,
 * so every route has a visible entry at every width.
 */
export const SECONDARY_SECTIONS: readonly NavSection[] = [
    {
        id: 'plan',
        label: 'Plan',
        items: [
            { id: 'planner', label: 'Planner', href: '/adaptive-tracker', icon: 'event_note', description: 'Adaptive weekly schedule' },
            { id: 'exams', label: 'Exams', href: '/exams', icon: 'school', description: 'Your targets and dates' },
        ],
    },
    {
        id: 'learn',
        label: 'Learn',
        items: [
            { id: 'roadmap', label: 'Roadmap', href: '/roadmap', icon: 'map', description: 'Syllabus as a visual map' },
            { id: 'resources', label: 'Resources', href: '/resources', icon: 'folder_open', description: 'Free links by exam and subject' },
            { id: 'videos', label: 'Videos', href: '/videos', icon: 'smart_display', description: 'Recommended talks and your courses' },
        ],
    },
    {
        id: 'improve',
        label: 'Study better',
        items: [
            {
                id: 'study-techniques',
                label: 'Study techniques',
                href: '/study-techniques',
                icon: 'lightbulb',
                description: 'Pomodoro, active recall, habits and your progress',
                // The old Methods and Tips pages redirect here.
                also: ['/methods', '/tips'],
            },
        ],
    },
    {
        id: 'app',
        label: 'App',
        items: [
            { id: 'settings', label: 'Settings', href: '/settings', icon: 'settings', description: 'Profile, theme, reminders, AI key' },
            { id: 'disclaimer', label: 'Disclaimer', href: '/disclaimer', icon: 'info', description: 'Hobby project, not a government site' },
        ],
    },
];

export const SECONDARY_ITEMS: readonly NavItem[] = SECONDARY_SECTIONS.flatMap((s) => s.items);

/** Every page in one list: the primary destinations first, then the secondary sections. Used by the All pages sheet and Settings. */
export const ALL_SECTIONS: readonly NavSection[] = [{ id: 'study', label: 'Study', items: PRIMARY_ITEMS }, ...SECONDARY_SECTIONS];

/** Sections reduced to the items whose label, description or section name contains every word of the query. */
export function filterSections(sections: readonly NavSection[], query: string): NavSection[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [...sections];
    return sections
        .map((section) => ({
            ...section,
            items: section.items.filter((item) => {
                const haystack = `${item.label} ${item.description ?? ''} ${section.label}`.toLowerCase();
                return words.every((w) => haystack.includes(w));
            }),
        }))
        .filter((section) => section.items.length > 0);
}

export const TAB_ITEMS: readonly NavItem[] = PRIMARY_ITEMS;
export const RAIL_ITEMS: readonly NavItem[] = PRIMARY_ITEMS;
/** Rail (tablet) More sheet: every secondary item. Phones use the Explore tab instead. */
export const MORE_SHEET_ITEMS: readonly NavItem[] = SECONDARY_ITEMS;

const EXTRA_TITLES: ReadonlyArray<readonly [string, string]> = [['/welcome', 'Welcome']];

export const APP_NAME = 'Smart Aspirant';

function matchesPrefix(pathname: string, prefix: string): boolean {
    return pathname === prefix || pathname.startsWith(prefix + '/');
}

export function isItemActive(pathname: string | null, item: NavItem): boolean {
    if (!pathname) return false;
    return matchesPrefix(pathname, item.href) || (item.also ?? []).some((p) => matchesPrefix(pathname, p));
}

/** True when the current route lives behind the More button on a given nav surface. */
export function isAnyActive(pathname: string | null, items: readonly NavItem[]): boolean {
    return items.some((i) => isItemActive(pathname, i));
}

export function titleForPath(pathname: string | null): string {
    if (!pathname) return APP_NAME;
    const all = [...PRIMARY_ITEMS, ...SECONDARY_ITEMS];
    const hit = all.find((i) => isItemActive(pathname, i));
    if (hit) return hit.label;
    const extra = EXTRA_TITLES.find(([p]) => matchesPrefix(pathname, p));
    return extra ? extra[1] : APP_NAME;
}

/** Name of the section a secondary route belongs to ("Plan", "Learn", "Study better", "App"), or null for primary and unknown routes. */
export function sectionLabelForPath(pathname: string | null): string | null {
    if (!pathname) return null;
    const hit = SECONDARY_SECTIONS.find((s) => s.items.some((i) => isItemActive(pathname, i)));
    return hit ? hit.label : null;
}

/** Browser tab title, e.g. "Study tips | Smart Aspirant". */
export function documentTitleForPath(pathname: string | null): string {
    const title = titleForPath(pathname);
    return title === APP_NAME ? APP_NAME : `${title} | ${APP_NAME}`;
}

/** "3 days", "1 day", "Today", or "Set date" when no upcoming date is known. */
export function formatDaysLeft(days: number | null): string {
    if (days === null || days < 0) return 'Set date';
    if (days === 0) return 'Today';
    return days === 1 ? '1 day' : `${days} days`;
}

/** Up to two initials from a display name; "G" for empty input. */
export function initialsOf(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'G';
    const first = parts[0][0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
    return (first + last).toUpperCase();
}
