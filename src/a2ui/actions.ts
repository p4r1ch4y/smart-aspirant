/**
 * Local handler for every action a surface reports. There is no agent: a tap is turned into a
 * route change, an external link, a pin toggle, or the start of a planner task.
 *
 * Surfaces may later be composed by Gemini (Task 10), so action context is untrusted:
 * - `navigate` accepts only known in-app routes (same origin, no protocol, no `//`).
 * - `openUrl` accepts only https URLs from the curated resource list or the hand-off sites.
 *   `openResource` is preferred: it takes a resource id and looks the URL up itself.
 * - `togglePin` accepts only ids from the curated resource list.
 * Anything else is ignored and reported through `onRejected`.
 */
import type { A2uiAction } from './session';

/** In-app routes a surface may link to. Query strings are allowed; fragments are dropped. */
export const ALLOWED_ROUTES: ReadonlySet<string> = new Set([
    '/dashboard', '/adaptive-tracker', '/tracker', '/syllabus', '/exams', '/explore',
    '/roadmap', '/resources', '/videos', '/library', '/study-techniques', '/methods', '/tips',
    '/settings', '/disclaimer', '/welcome',
]);

export const FOCUS_PRESETS = ['25', '50', '90', 'free'] as const;

export interface ActionDeps {
    navigate: (href: string) => void;
    /** Opens an external https URL in a new tab, without opener access. */
    openExternal: (url: string) => void;
    /** Pins or unpins a resource. Returns false when the pin limit refused it. */
    togglePin: (id: string) => boolean | void;
    /** Starts a pending planner task (then the caller usually navigates to the planner). */
    startTask?: (taskId: string) => void;
    /** Opens a named sheet or panel owned by the page, for example the intro. */
    openPanel?: (panel: string) => void;
    resourceUrl: (id: string) => string | null;
    isKnownUrl: (url: string) => boolean;
    onRejected?: (reason: string, action: A2uiAction) => void;
}

/** Normalised in-app href, or null when it is not an allowed route. */
export function safeRoute(href: unknown): string | null {
    if (typeof href !== 'string' || href.length > 300) return null;
    if (!href.startsWith('/') || href.startsWith('//') || href.includes('\\')) return null;
    let url: URL;
    try {
        url = new URL(href, 'http://route.invalid');
    } catch {
        return null;
    }
    if (url.origin !== 'http://route.invalid') return null;
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (!ALLOWED_ROUTES.has(path)) return null;
    return path + url.search;
}

/** The URL when it is https and known to the app, else null. */
export function safeExternalUrl(raw: unknown, isKnownUrl: (url: string) => boolean): string | null {
    if (typeof raw !== 'string' || raw.length > 2000) return null;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return isKnownUrl(url.href) || isKnownUrl(raw) ? url.href : null;
}

/** `/tracker` with an optional preset and exam/topic, all checked. */
export function focusRoute(ctx: Record<string, unknown>): string {
    const q = new URLSearchParams();
    const preset = typeof ctx.preset === 'string' ? ctx.preset : typeof ctx.minutes === 'number' ? String(ctx.minutes) : null;
    const idPattern = /^[a-z0-9][a-z0-9._-]{0,80}$/i;
    if (typeof ctx.examId === 'string' && idPattern.test(ctx.examId)) q.set('exam', ctx.examId);
    if (typeof ctx.topicId === 'string' && idPattern.test(ctx.topicId)) q.set('topic', ctx.topicId);
    if (preset && (FOCUS_PRESETS as readonly string[]).includes(preset)) q.set('preset', preset);
    const s = q.toString();
    return s ? `/tracker?${s}` : '/tracker';
}

export type ActionResult = 'handled' | 'rejected';

export function createActionDispatcher(deps: ActionDeps): (action: A2uiAction) => ActionResult {
    const reject = (reason: string, action: A2uiAction): ActionResult => {
        deps.onRejected?.(reason, action);
        return 'rejected';
    };

    return (action) => {
        const ctx = action.context ?? {};
        switch (action.name) {
            case 'navigate': {
                const href = safeRoute(ctx.href);
                if (!href) return reject(`route not allowed: ${String(ctx.href)}`, action);
                deps.navigate(href);
                return 'handled';
            }
            case 'openResource': {
                const url = typeof ctx.id === 'string' ? deps.resourceUrl(ctx.id) : null;
                if (!url) return reject(`unknown resource: ${String(ctx.id)}`, action);
                deps.openExternal(url);
                return 'handled';
            }
            case 'openUrl': {
                const url = safeExternalUrl(ctx.url, deps.isKnownUrl);
                if (!url) return reject(`url not allowed: ${String(ctx.url)}`, action);
                deps.openExternal(url);
                return 'handled';
            }
            case 'startFocus': {
                deps.navigate(focusRoute(ctx));
                return 'handled';
            }
            case 'startTask': {
                if (typeof ctx.taskId !== 'string' || !deps.startTask) return reject('no task to start', action);
                deps.startTask(ctx.taskId);
                deps.navigate('/adaptive-tracker');
                return 'handled';
            }
            case 'togglePin': {
                if (typeof ctx.id !== 'string' || !deps.resourceUrl(ctx.id)) return reject(`unknown resource: ${String(ctx.id)}`, action);
                deps.togglePin(ctx.id);
                return 'handled';
            }
            case 'openPanel': {
                if (typeof ctx.panel !== 'string' || !deps.openPanel) return reject('no panel handler', action);
                deps.openPanel(ctx.panel);
                return 'handled';
            }
            default:
                return reject(`unknown action: ${action.name}`, action);
        }
    };
}
