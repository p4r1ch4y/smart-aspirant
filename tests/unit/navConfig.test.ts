import { describe, expect, it } from 'vitest';
import {
    MORE_SHEET_ITEMS, PRIMARY_ITEMS, SECONDARY_ITEMS, TAB_ITEMS,
    formatDaysLeft, initialsOf, isAnyActive, isItemActive, titleForPath,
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
    it('maps both /methods and /tips to one label', () => {
        expect(titleForPath('/methods')).toBe('Study Techniques');
        expect(titleForPath('/tips')).toBe('Study Techniques');
    });
    it('handles nested, extra and unknown routes', () => {
        expect(titleForPath('/syllabus/upsc-cse')).toBe('Syllabus');
        expect(titleForPath('/roadmap')).toBe('Roadmap');
        expect(titleForPath('/nope')).toBe('Smart Aspirant');
        expect(titleForPath(null)).toBe('Smart Aspirant');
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
        expect(isItemActive('/videos', byId('videos'))).toBe(true);
    });
});

describe('nav groups', () => {
    it('tab bar has 4 tabs, More sheet starts with Exams', () => {
        expect(TAB_ITEMS.map((i) => i.id)).toEqual(['today', 'planner', 'focus', 'syllabus']);
        expect(MORE_SHEET_ITEMS[0].id).toBe('exams');
        expect(isAnyActive('/exams', MORE_SHEET_ITEMS)).toBe(true);
        expect(isAnyActive('/dashboard', MORE_SHEET_ITEMS)).toBe(false);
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
