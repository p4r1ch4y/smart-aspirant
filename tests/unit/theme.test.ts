// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
    DEFAULT_THEME, THEME_BOOT_SCRIPT, applyTheme, migrateTheme, parseTheme, resolveMode, serializeTheme,
} from '@/design-kit/theme/themeCore';

describe('parseTheme', () => {
    it('returns defaults for null, empty and corrupt input', () => {
        expect(parseTheme(null)).toEqual(DEFAULT_THEME);
        expect(parseTheme('')).toEqual(DEFAULT_THEME);
        expect(parseTheme('{nope')).toEqual(DEFAULT_THEME);
        expect(parseTheme('42')).toEqual(DEFAULT_THEME);
    });
    it('reads valid values and falls back per field', () => {
        expect(parseTheme('{"mode":"dark","accent":"forest"}')).toEqual({ mode: 'dark', accent: 'forest' });
        expect(parseTheme('{"mode":"neon","accent":"orange"}')).toEqual({ mode: 'system', accent: 'orange' });
        expect(parseTheme('{"mode":"light","accent":"pink"}')).toEqual({ mode: 'light', accent: 'default' });
    });
    it('round-trips through serializeTheme', () => {
        const s = { mode: 'light', accent: 'paper' } as const;
        expect(parseTheme(serializeTheme(s))).toEqual(s);
    });
});

describe('migrateTheme', () => {
    it('keeps stored state and ignores the legacy key', () => {
        const r = migrateTheme('{"mode":"dark","accent":"default"}', 'forest');
        expect(r).toEqual({ state: { mode: 'dark', accent: 'default' }, migrated: false });
    });
    it('carries over a valid legacy accent once, mode follows system', () => {
        expect(migrateTheme(null, 'paper')).toEqual({ state: { mode: 'system', accent: 'paper' }, migrated: true });
    });
    it('ignores an invalid or missing legacy accent', () => {
        expect(migrateTheme(null, 'bogus')).toEqual({ state: DEFAULT_THEME, migrated: false });
        expect(migrateTheme(null, null)).toEqual({ state: DEFAULT_THEME, migrated: false });
    });
});

describe('resolveMode', () => {
    it('follows the system flag only in system mode', () => {
        expect(resolveMode('system', true)).toBe('dark');
        expect(resolveMode('system', false)).toBe('light');
        expect(resolveMode('light', true)).toBe('light');
        expect(resolveMode('dark', false)).toBe('dark');
    });
});

describe('applyTheme and boot script', () => {
    const root = document.documentElement;
    beforeEach(() => {
        localStorage.clear();
        root.classList.remove('dark');
        root.removeAttribute('data-accent');
        window.matchMedia = ((q: string) => ({ matches: true, media: q })) as unknown as typeof window.matchMedia;
    });

    it('applyTheme sets the class and accent attribute', () => {
        applyTheme({ mode: 'dark', accent: 'forest' }, false);
        expect(root.classList.contains('dark')).toBe(true);
        expect(root.getAttribute('data-accent')).toBe('forest');
        applyTheme({ mode: 'light', accent: 'default' }, true);
        expect(root.classList.contains('dark')).toBe(false);
        expect(root.hasAttribute('data-accent')).toBe(false);
    });

    it('boot script applies stored theme', () => {
        localStorage.setItem('aspirant_theme', '{"mode":"light","accent":"orange"}');
        new Function(THEME_BOOT_SCRIPT)();
        expect(root.classList.contains('dark')).toBe(false);
        expect(root.getAttribute('data-accent')).toBe('orange');
    });

    it('boot script follows system and migrates the legacy key', () => {
        localStorage.setItem('app-theme', 'paper');
        new Function(THEME_BOOT_SCRIPT)();
        expect(root.classList.contains('dark')).toBe(true);
        expect(root.getAttribute('data-accent')).toBe('paper');
        expect(localStorage.getItem('app-theme')).toBeNull();
        expect(parseTheme(localStorage.getItem('aspirant_theme'))).toEqual({ mode: 'system', accent: 'paper' });
    });

    it('boot script survives corrupt storage', () => {
        localStorage.setItem('aspirant_theme', '{bad');
        expect(() => new Function(THEME_BOOT_SCRIPT)()).not.toThrow();
        expect(root.classList.contains('dark')).toBe(true);
    });
});
