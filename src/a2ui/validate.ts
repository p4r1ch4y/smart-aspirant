/**
 * Pre-flight check run on every message batch before it reaches the MessageProcessor.
 *
 * The processor validates property types but accepts a component name it does not know and
 * only fails when it renders. It also lets a surface call any catalog function, including
 * `openUrl`. Surfaces here come from our own builders today, but a Gemini-composed surface
 * (Task 10) is untrusted input, so this gate is strict from the start: known components
 * only, a short list of pure functions, our catalogs only, and size limits.
 */
import type { A2uiMessage } from './session';

export interface ValidationLimits {
    maxComponents: number;
    maxDataBytes: number;
}

export const DEFAULT_LIMITS: ValidationLimits = { maxComponents: 200, maxDataBytes: 100_000 };

/** Pure formatting and validation functions a surface may call. `openUrl` is deliberately absent: links go through the action allowlist. */
export const ALLOWED_FUNCTIONS: ReadonlySet<string> = new Set([
    'formatString', 'formatNumber', 'formatCurrency', 'formatDate', 'pluralize',
    'and', 'or', 'not', 'required', 'regex', 'length', 'numeric', 'email',
]);

const ALLOWED_MESSAGE_KEYS = ['createSurface', 'updateComponents', 'updateDataModel', 'deleteSurface'] as const;

export interface CatalogLike {
    id: string;
    components: ReadonlyMap<string, unknown>;
}

function isRecord(v: unknown): v is Record<string, unknown> {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Collects every `@call` function name used anywhere inside a value. */
function collectCalls(value: unknown, into: Set<string>, depth = 0): void {
    if (depth > 30) throw new Error('nesting too deep');
    if (Array.isArray(value)) {
        for (const v of value) collectCalls(v, into, depth + 1);
    } else if (isRecord(value)) {
        for (const [k, v] of Object.entries(value)) {
            if (k === '@call' && typeof v === 'string') into.add(v);
            else collectCalls(v, into, depth + 1);
        }
    }
}

/** Returns a short reason when the batch must be refused, or null when it is fine. */
export function checkMessages(
    messages: readonly A2uiMessage[],
    catalogs: readonly CatalogLike[],
    limits: ValidationLimits = DEFAULT_LIMITS,
): string | null {
    const catalogIds = new Set(catalogs.map((c) => c.id));
    const componentNames = new Set(catalogs.flatMap((c) => [...c.components.keys()]));
    let componentCount = 0;

    for (const msg of messages) {
        if (!isRecord(msg)) return 'message is not an object';
        if (msg.version !== '1.0') return `unsupported protocol version ${String(msg.version)}`;
        const keys = ALLOWED_MESSAGE_KEYS.filter((k) => k in msg);
        if (keys.length !== 1) return 'message must carry exactly one of createSurface, updateComponents, updateDataModel or deleteSurface';

        if (msg.createSurface !== undefined) {
            const cs = msg.createSurface;
            if (!isRecord(cs) || typeof cs.surfaceId !== 'string') return 'createSurface needs a surfaceId';
            if (typeof cs.catalogId === 'string' && !catalogIds.has(cs.catalogId)) return `unknown catalog ${cs.catalogId}`;
        }

        if (msg.updateComponents !== undefined) {
            const uc = msg.updateComponents;
            if (!isRecord(uc) || !Array.isArray(uc.components)) return 'updateComponents needs a components array';
            for (const c of uc.components) {
                if (!isRecord(c) || typeof c.id !== 'string') return 'component without an id';
                if (typeof c.component !== 'string' || !componentNames.has(c.component)) {
                    return `component "${String(c.component)}" is not in the catalog`;
                }
                const own = c['@catalogId'];
                if (own !== undefined && (typeof own !== 'string' || !catalogIds.has(own))) return `unknown catalog ${String(own)}`;
                componentCount += 1;
            }
            if (componentCount > limits.maxComponents) return `more than ${limits.maxComponents} components`;
            const calls = new Set<string>();
            try {
                collectCalls(uc.components, calls);
            } catch (e) {
                return e instanceof Error ? e.message : 'invalid components';
            }
            for (const name of calls) {
                if (!ALLOWED_FUNCTIONS.has(name)) return `function "${name}" is not allowed in a surface`;
            }
        }

        if (msg.updateDataModel !== undefined) {
            const size = JSON.stringify(msg.updateDataModel).length;
            if (size > limits.maxDataBytes) return 'data model too large';
        }
    }
    return null;
}
