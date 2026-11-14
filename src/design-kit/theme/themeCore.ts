export type ThemeMode = 'light' | 'dark' | 'system';
export type Accent = 'default' | 'paper' | 'deep-blue' | 'forest' | 'orange';

export interface ThemeState {
    mode: ThemeMode;
    accent: Accent;
}

export const THEME_KEY = 'aspirant_theme';
export const LEGACY_THEME_KEY = 'app-theme';

export const MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];

export const ACCENTS: readonly { id: Accent; name: string; color: string }[] = [
    { id: 'default', name: 'Brand Blue', color: '#0f74d1' },
    { id: 'paper', name: 'Paper Yellow', color: '#eab308' },
    { id: 'deep-blue', name: 'Deep Blue', color: '#2563eb' },
    { id: 'forest', name: 'Forest Green', color: '#15803d' },
    { id: 'orange', name: 'Focus Orange', color: '#c2410c' },
];

export const DEFAULT_THEME: ThemeState = { mode: 'system', accent: 'default' };

export function isMode(v: unknown): v is ThemeMode {
    return typeof v === 'string' && (MODES as readonly string[]).includes(v);
}

export function isAccent(v: unknown): v is Accent {
    return typeof v === 'string' && ACCENTS.some((a) => a.id === v);
}

/** Parses the stored JSON. Anything invalid falls back field by field to the defaults. */
export function parseTheme(raw: string | null | undefined): ThemeState {
    if (!raw) return { ...DEFAULT_THEME };
    try {
        const o: unknown = JSON.parse(raw);
        if (o && typeof o === 'object') {
            const rec = o as Record<string, unknown>;
            return {
                mode: isMode(rec.mode) ? rec.mode : DEFAULT_THEME.mode,
                accent: isAccent(rec.accent) ? rec.accent : DEFAULT_THEME.accent,
            };
        }
    } catch {
        // corrupt value: use defaults
    }
    return { ...DEFAULT_THEME };
}

export function serializeTheme(state: ThemeState): string {
    return JSON.stringify({ mode: state.mode, accent: state.accent });
}

/**
 * Resolves what to show. When nothing is stored yet, a valid legacy accent id
 * ("app-theme") is carried over once, with the mode following the system.
 */
export function migrateTheme(
    stored: string | null | undefined,
    legacyAccent: string | null | undefined,
): { state: ThemeState; migrated: boolean } {
    if (stored) return { state: parseTheme(stored), migrated: false };
    if (isAccent(legacyAccent)) {
        return { state: { mode: DEFAULT_THEME.mode, accent: legacyAccent }, migrated: true };
    }
    return { state: { ...DEFAULT_THEME }, migrated: false };
}

export function resolveMode(mode: ThemeMode, systemDark: boolean): 'light' | 'dark' {
    if (mode === 'system') return systemDark ? 'dark' : 'light';
    return mode;
}

/** Applies the theme to <html>. Browser only. */
export function applyTheme(state: ThemeState, systemDark: boolean): void {
    const root = document.documentElement;
    root.classList.toggle('dark', resolveMode(state.mode, systemDark) === 'dark');
    if (state.accent === 'default') root.removeAttribute('data-accent');
    else root.setAttribute('data-accent', state.accent);
}

/**
 * Static boot script, inlined in <head> so the theme is set before first paint.
 * Mirrors parseTheme / migrateTheme / applyTheme. Contains no interpolated data.
 */
export const THEME_BOOT_SCRIPT =
    "(function(){try{var d=document.documentElement,A=['default','paper','deep-blue','forest','orange'],m='system',a='default',s=localStorage.getItem('aspirant_theme');" +
    "if(s){try{var o=JSON.parse(s);if(o&&(o.mode==='light'||o.mode==='dark'||o.mode==='system'))m=o.mode;if(o&&A.indexOf(o.accent)>-1)a=o.accent}catch(e){}}" +
    "else{var l=localStorage.getItem('app-theme');if(l&&A.indexOf(l)>-1){a=l;localStorage.setItem('aspirant_theme',JSON.stringify({mode:m,accent:a}));localStorage.removeItem('app-theme')}}" +
    "var k=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);" +
    "d.classList.toggle('dark',k);if(a==='default')d.removeAttribute('data-accent');else d.setAttribute('data-accent',a)}catch(e){}})();";
