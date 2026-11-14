import { describe, expect, it } from 'vitest';
import { stripSeededMockHistory } from '@/utils/legacyCleanup';
import { DayPlan, Task, TaskStatus } from '@/types/tracker';

const seeded = (id: '1' | '2'): Task =>
    id === '1'
        ? { id: '1', title: 'Components', status: TaskStatus.COMPLETED, type: 'CORE', durationMinutes: 30, description: '', subject: 'Frontend', topic: 'React' }
        : { id: '2', title: 'Data Types', status: TaskStatus.COMPLETED, type: 'REVIEW', durationMinutes: 30, description: '', subject: 'CS Basics', topic: 'Variables' };

const real: Task = {
    id: 'a1b2', title: 'Fundamental Rights', status: TaskStatus.COMPLETED, type: 'CORE',
    durationMinutes: 45, description: '', subject: 'Polity', topic: 'Part III',
};

const day = (id: string, tasks: Task[], extra: Partial<DayPlan> = {}): DayPlan => ({ id, date: `${id}T10:00:00.000Z`, tasks, ...extra });

describe('stripSeededMockHistory', () => {
    it('drops days that only held seeded demo tasks', () => {
        const out = stripSeededMockHistory([day('2026-10-01', [seeded('1'), seeded('2')]), day('2026-10-02', [])]);
        expect(out).toEqual([]);
    });

    it('keeps real tasks on mixed days', () => {
        const out = stripSeededMockHistory([day('2026-10-03', [seeded('1'), real])]);
        expect(out).toHaveLength(1);
        expect(out[0].tasks).toEqual([real]);
    });

    it('keeps an empty day that has a reflection', () => {
        const out = stripSeededMockHistory([day('2026-10-04', [seeded('2')], { reflection: 'Rough day' })]);
        expect(out).toHaveLength(1);
        expect(out[0].tasks).toEqual([]);
    });

    it('does not touch real tasks that merely reuse id "1"', () => {
        const lookalike: Task = { ...real, id: '1' };
        expect(stripSeededMockHistory([day('2026-10-05', [lookalike])])[0].tasks).toEqual([lookalike]);
    });
});
