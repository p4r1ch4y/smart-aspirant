// Pure helpers for planner task dependencies and the offline "Behind today?" simplifier.

export interface DependentTask {
    id: string;
    dependsOn: readonly string[];
    status: 'pending' | 'done' | 'skipped';
}

/**
 * Cleans dependency lists: unknown ids, self references and cycles are dropped. A cycle is broken at the
 * edge that closes it (depth-first, in list order), so A->B->A keeps A->B and drops B->A.
 */
export function sanitizeDependencies<T extends { id: string; dependsOn: readonly string[] }>(tasks: readonly T[]): T[] {
    const known = new Set(tasks.map(t => t.id));
    const deps = new Map<string, string[]>();
    for (const t of tasks) {
        deps.set(t.id, [...new Set(t.dependsOn)].filter(d => d !== t.id && known.has(d)));
    }
    const state = new Map<string, 'visiting' | 'done'>();
    const visit = (id: string): void => {
        state.set(id, 'visiting');
        deps.set(id, (deps.get(id) ?? []).filter(d => {
            if (state.get(d) === 'visiting') return false;
            if (!state.has(d)) visit(d);
            return true;
        }));
        state.set(id, 'done');
    };
    for (const t of tasks) if (!state.has(t.id)) visit(t.id);
    return tasks.map(t => ({ ...t, dependsOn: deps.get(t.id) ?? [] }));
}

/** A task is locked while any task it depends on is still pending. Done or skipped dependencies unlock it. */
export function isLocked(task: Pick<DependentTask, 'dependsOn'>, tasks: readonly DependentTask[]): boolean {
    return waitingFor(task, tasks).length > 0;
}

/** The pending tasks this one waits for. */
export function waitingFor<T extends DependentTask>(task: Pick<DependentTask, 'dependsOn'>, tasks: readonly T[]): T[] {
    if (task.dependsOn.length === 0) return [];
    const byId = new Map(tasks.map(t => [t.id, t]));
    return task.dependsOn.map(d => byId.get(d)).filter((t): t is T => !!t && t.status === 'pending');
}

export const SIMPLIFIED_MAX_CARDS = 3;

/** Offline lighter day: keep reviews first, halve minutes, cut to three cards. */
export function simplify<T extends { kind: string; minutes: number }>(cards: readonly T[]): T[] {
    const reviews = cards.filter(c => c.kind === 'review');
    const rest = cards.filter(c => c.kind !== 'review');
    return [...reviews, ...rest]
        .slice(0, SIMPLIFIED_MAX_CARDS)
        .map(c => ({ ...c, minutes: Math.max(5, Math.round(c.minutes / 2)) }));
}
