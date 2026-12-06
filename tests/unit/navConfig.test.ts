import { describe, expect, it } from 'vitest';
import {
    ALL_SECTIONS, EMPHASISED_TAB_ID, MORE_SHEET_ITEMS, PRIMARY_ITEMS, SECONDARY_ITEMS, SECONDARY_SECTIONS, TAB_ITEMS,
    documentTitleForPath, filterSections, formatDaysLeft, initialsOf, isAnyActive, isItemActive, sectionLabelForPath, titleForPath,
    type NavItem,
} from '@/components/shell/navConfig';
import { ACCOUNT_ITEM_IDS } from '@/components/shell/AccountSheet';
import { ALLOWED_ROUTES } from '@/a2ui/actions';

const byId = (id: string) => [...PRIMARY_ITEMS, ...SECONDARY_ITEMS].find((i) => i.id === id)!;

describe('titleForPath', () => {
    it('maps primary and secondary routes', () => {
        expect(titleForPath('/dashboard')).toBe('Today');
        expect(titleForPath('/explore')).toBe('Explore');
        expect(titleForPath('/library')).toBe('Saved');
        expect(titleForPath('/adaptive-tracker')).toBe('Planner');
        expect(titleForPath('/tracker')).toBe('Focus');
        expect(titleForPath('/settings')).toBe('Settings');
        expect(titleForPath('/videos')).toBe('Videos');
    });
    it('maps /methods and /tips to the one Study techniques page', () => {
        expect(titleForPath('/methods')).toBe('Study techniques');
        expect(titleForPath('/tips')).toBe('Study techniques');
        expect(titleForPath('/study-techniques')).toBe('Study techniques');
    });
    it('handles nested, extra and unknown routes', () => {
        expect(titleForPath('/syllabus/upsc-cse')).toBe('Syllabus');
        expect(titleForPath('/roadmap')).toBe('Roadmap');
        expect(titleForPath('/videos')).toBe('Videos');
        expect(titleForPath('/disclaimer')).toBe('Disclaimer');
        expect(titleForPath('/welcome')).toBe('Welcome');
        expect(titleForPath('/nope')).toBe('Smart Aspirant');
        expect(titleForPath(null)).toBe('Smart Aspirant');
    });
});

describe('documentTitleForPath', () => {
    it('adds the app name after the page title', () => {
        expect(documentTitleForPath('/tips')).toBe('Study techniques | Smart Aspirant');
        expect(documentTitleForPath('/nope')).toBe('Smart Aspirant');
    });
});

describe('isItemActive', () => {
    it('matches exact and child paths only on segment boundaries', () => {
        expect(isItemActive('/tracker', byId('focus'))).toBe(true);
        expect(isItemActive('/tracker/x', byId('focus'))).toBe(true);
        expect(isItemActive('/tracker-old', byId('focus'))).toBe(false);
        expect(isItemActive('/adaptive-tracker', byId('focus'))).toBe(false);
        expect(isItemActive(null, byId('focus'))).toBe(false);
    });
    it('uses the also list', () => {
        expect(isItemActive('/tips', byId('study-techniques'))).toBe(true);
        expect(isItemActive('/methods', byId('study-techniques'))).toBe(true);
        const item: NavItem = { id: 'x', label: 'X', href: '/x', icon: 'home', also: ['/y'] };
        expect(isItemActive('/y/1', item)).toBe(true);
        expect(isItemActive('/z', item)).toBe(false);
    });
});

describe('nav groups', () => {
    it('tab bar is Today, Syllabus, Focus (centre), Explore, Saved', () => {
        expect(TAB_ITEMS.map((i) => i.id)).toEqual(['today', 'syllabus', 'focus', 'explore', 'saved']);
        expect(TAB_ITEMS[2].id).toBe(EMPHASISED_TAB_ID);
        expect(MORE_SHEET_ITEMS).toEqual(SECONDARY_ITEMS);
        expect(isAnyActive('/exams', MORE_SHEET_ITEMS)).toBe(true);
        expect(isAnyActive('/dashboard', MORE_SHEET_ITEMS)).toBe(false);
    });

    it('gives every app page exactly one visible entry', () => {
        const pages = ['/dashboard', '/syllabus', '/tracker', '/explore', '/library', '/adaptive-tracker', '/exams',
            '/roadmap', '/videos', '/resources', '/study-techniques', '/methods', '/tips', '/settings', '/disclaimer'];
        const all = [...PRIMARY_ITEMS, ...SECONDARY_ITEMS];
        for (const page of pages) {
            expect(all.filter((i) => isItemActive(page, i)), page).toHaveLength(1);
        }
        const hrefs = all.map((i) => i.href);
        expect(new Set(hrefs).size).toBe(hrefs.length);
    });

    it('keeps every route a surface may link to reachable from navigation', () => {
        const all = [...PRIMARY_ITEMS, ...SECONDARY_ITEMS];
        for (const route of ALLOWED_ROUTES) {
            if (route === '/welcome') continue; // onboarding, linked from Home and Exams
            expect(all.some((i) => isItemActive(route, i)), route).toBe(true);
        }
    });

    it('lists Settings, Exams and Planner in the avatar menu', () => {
        expect(ACCOUNT_ITEM_IDS).toEqual(['settings', 'exams', 'planner', 'disclaimer']);
        for (const id of ACCOUNT_ITEM_IDS) expect(SECONDARY_ITEMS.some((i) => i.id === id), id).toBe(true);
    });

    it('names the section a secondary page belongs to', () => {
        expect(SECONDARY_SECTIONS.map((s) => s.label)).toEqual(['Plan', 'Learn', 'Study better', 'App']);
        expect(sectionLabelForPath('/tips')).toBe('Study better');
        expect(sectionLabelForPath('/roadmap')).toBe('Learn');
        expect(sectionLabelForPath('/adaptive-tracker')).toBe('Plan');
        expect(sectionLabelForPath('/disclaimer')).toBe('App');
        expect(sectionLabelForPath('/dashboard')).toBeNull();
        expect(sectionLabelForPath('/explore')).toBeNull();
        expect(sectionLabelForPath(null)).toBeNull();
    });
});

describe('filterSections', () => {
    const ids = (q: string) => filterSections(ALL_SECTIONS, q).flatMap((s) => s.items.map((i) => i.id));
    it('returns every page for an empty query', () => {
        expect(ids('  ')).toHaveLength(PRIMARY_ITEMS.length + SECONDARY_ITEMS.length);
    });
    it('matches label, description and section name, case-insensitively', () => {
        expect(ids('ROADMAP')).toEqual(['roadmap']);
        expect(ids('pomodoro')).toEqual(['study-techniques']);
        expect(ids('study better')).toEqual(['study-techniques']);
    });
    it('requires every word and drops empty sections', () => {
        expect(ids('study zzz')).toEqual([]);
        expect(filterSections(ALL_SECTIONS, 'disclaimer').map((s) => s.id)).toEqual(['app']);
    });
});

describe('formatDaysLeft and initialsOf', () => {
    it('formats days', () => {
        expect(formatDaysLeft(null)).toBe('Set date');
        expect(formatDaysLeft(0)).toBe('Today');
        expect(formatDaysLeft(1)).toBe('1 day');
        expect(formatDaysLeft(42)).toBe('42 days');
    });
    it('builds initials', () => {
        expect(initialsOf('')).toBe('G');
        expect(initialsOf('asha')).toBe('A');
        expect(initialsOf(' ravi kumar sharma ')).toBe('RS');
    });
});
