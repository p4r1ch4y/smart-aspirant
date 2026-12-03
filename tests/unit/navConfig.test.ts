import { describe, expect, it } from 'vitest';
import {
    ALL_SECTIONS, MORE_SHEET_ITEMS, PRIMARY_ITEMS, SECONDARY_ITEMS, SECONDARY_SECTIONS, TAB_ITEMS,
    documentTitleForPath, filterSections, formatDaysLeft, initialsOf, isAnyActive, isItemActive, sectionLabelForPath, titleForPath,
    type NavItem,
} from '@/components/shell/navConfig';

const byId = (id: string) => [...PRIMARY_ITEMS, ...SECONDARY_ITEMS].find((i) => i.id === id)!;

describe('titleForPath', () => {
    it('maps primary and secondary routes', () => {
        expect(titleForPath('/dashboard')).toBe('Today');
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
    it('tab bar has 4 tabs, More sheet starts with Exams', () => {
        expect(TAB_ITEMS.map((i) => i.id)).toEqual(['today', 'planner', 'focus', 'syllabus']);
        expect(MORE_SHEET_ITEMS[0].id).toBe('exams');
        expect(isAnyActive('/exams', MORE_SHEET_ITEMS)).toBe(true);
        expect(isAnyActive('/dashboard', MORE_SHEET_ITEMS)).toBe(false);
    });
    it('gives every app page exactly one visible entry', () => {
        const pages = ['/roadmap', '/videos', '/resources', '/library', '/methods', '/tips', '/settings', '/disclaimer'];
        for (const page of pages) {
            const hits = SECONDARY_ITEMS.filter((i) => isItemActive(page, i));
            expect(hits, page).toHaveLength(1);
        }
        const hrefs = [...PRIMARY_ITEMS, ...SECONDARY_ITEMS].map((i) => i.href);
        expect(new Set(hrefs).size).toBe(hrefs.length);
    });
    it('names the section a secondary page belongs to', () => {
        expect(SECONDARY_SECTIONS.map((s) => s.label)).toEqual(['Explore', 'Study better', 'App']);
        expect(sectionLabelForPath('/tips')).toBe('Study better');
        expect(sectionLabelForPath('/roadmap')).toBe('Explore');
        expect(sectionLabelForPath('/disclaimer')).toBe('App');
        expect(sectionLabelForPath('/dashboard')).toBeNull();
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
