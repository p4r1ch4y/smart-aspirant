import { describe, expect, it } from 'vitest';
import { isLocked, sanitizeDependencies, simplify, waitingFor } from '@/domain/planner/tasks';

const t = (id: string, dependsOn: string[] = [], status: 'pending' | 'done' | 'skipped' = 'pending') => ({ id, dependsOn, status });

describe('sanitizeDependencies', () => {
    it('drops a self dependency', () => {
        expect(sanitizeDependencies([t('a', ['a'])])[0].dependsOn).toEqual([]);
    });
    it('drops unknown ids', () => {
        expect(sanitizeDependencies([t('a', ['zzz', 'b']), t('b')])[0].dependsOn).toEqual(['b']);
    });
    it('breaks an A->B->A cycle at the closing edge', () => {
        const [a, b] = sanitizeDependencies([t('a', ['b']), t('b', ['a'])]);
        expect(a.dependsOn).toEqual(['b']);
        expect(b.dependsOn).toEqual([]);
    });
    it('breaks a longer cycle and keeps acyclic edges', () => {
        const out = sanitizeDependencies([t('a', ['b']), t('b', ['c']), t('c', ['a', 'd']), t('d')]);
        expect(out.map(x => x.dependsOn)).toEqual([['b'], ['c'], ['d'], []]);
    });
    it('does not mutate its input', () => {
        const input = [t('a', ['a'])];
        sanitizeDependencies(input);
        expect(input[0].dependsOn).toEqual(['a']);
    });
});

describe('isLocked', () => {
    it('is locked only while a dependency is pending', () => {
        const all = [t('a'), t('b', ['a'])];
        expect(isLocked(all[1], all)).toBe(true);
        expect(waitingFor(all[1], all).map(x => x.id)).toEqual(['a']);
        expect(isLocked(t('b', ['a']), [t('a', [], 'done')])).toBe(false);
        expect(isLocked(t('b', ['a']), [t('a', [], 'skipped')])).toBe(false);
        expect(isLocked(t('b', ['gone']), [])).toBe(false);
    });
});

describe('simplify', () => {
    const cards = [
        { kind: 'new', minutes: 30, id: 1 },
        { kind: 'review', minutes: 20, id: 2 },
        { kind: 'task', minutes: 60, id: 3 },
        { kind: 'review', minutes: 10, id: 4 },
        { kind: 'task', minutes: 40, id: 5 },
    ];
    it('keeps reviews first, halves minutes and cuts to three', () => {
        const out = simplify(cards);
        expect(out.map(c => c.id)).toEqual([2, 4, 1]);
        expect(out.map(c => c.minutes)).toEqual([10, 5, 15]);
    });
    it('never goes below five minutes', () => {
        expect(simplify([{ kind: 'task', minutes: 6 }])[0].minutes).toBe(5);
    });
});
