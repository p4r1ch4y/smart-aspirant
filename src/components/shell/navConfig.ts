/** Single source of truth for app navigation, page titles and small pure helpers used by the shell. */

export interface NavItem {
    id: string;
    label: string;
    href: string;
    /** Material Symbols name. */
    icon: string;
    /** Extra route prefixes that also mark this item active. */
    also?: readonly string[];
}

/** Today, Planner, Focus, Syllabus, Exams. Tab bar shows the first four; the rail and sidebar show all five. */
export const PRIMARY_ITEMS: readonly NavItem[] = [
    { id: 'today', label: 'Today', href: '/dashboard', icon: 'today' },
    { id: 'planner', label: 'Planner', href: '/adaptive-tracker', icon: 'event_note' },
    { id: 'focus', label: 'Focus', href: '/tracker', icon: 'timer' },
    { id: 'syllabus', label: 'Syllabus', href: '/syllabus', icon: 'menu_book' },
    { id: 'exams', label: 'Exams', href: '/exams', icon: 'school' },
];

/** Sidebar "More" section and the More sheet (the sheet also lists Exams on phones). */
export const SECONDARY_ITEMS: readonly NavItem[] = [
    { id: 'resources', label: 'Resources', href: '/resources', icon: 'folder_open' },
    { id: 'library', label: 'Library', href: '/library', icon: 'local_library' },
    { id: 'study-techniques', label: 'Study Techniques', href: '/study-techniques', icon: 'lightbulb', also: ['/tips', '/methods'] },
    { id: 'videos', label: 'Videos', href: '/videos', icon: 'smart_display' },
    { id: 'settings', label: 'Settings', href: '/settings', icon: 'settings' },
];

export const TAB_ITEMS: readonly NavItem[] = PRIMARY_ITEMS.slice(0, 4);
export const RAIL_ITEMS: readonly NavItem[] = PRIMARY_ITEMS;
/** Phone More sheet: Exams first, then the secondary items. */
export const MORE_SHEET_ITEMS: readonly NavItem[] = [PRIMARY_ITEMS[4], ...SECONDARY_ITEMS];

const EXTRA_TITLES: ReadonlyArray<readonly [string, string]> = [
    ['/roadmap', 'Roadmap'],
    ['/welcome', 'Welcome'],
];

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
