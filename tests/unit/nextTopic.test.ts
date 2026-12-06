import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { nextTopicOf } from '@/components/home/useNextTopic';
import type { TodayCard } from '@/domain/planner/today';

const card = (over: Partial<TodayCard>): TodayCard => ({
    key: 'k', kind: 'new', title: 'Federalism', minutes: 30, subject: 'Polity', examId: 'upsc-cse', topicId: 'polity.fed',
    taskId: null, locked: false, ...over,
});
const pack = { shortName: 'UPSC' } as never;

describe('nextTopicOf (Home and Roadmap suggestion from the Planner list)', () => {
    it('takes the first review or new card, the same one Today shows first', () => {
        const cards = [card({ key: 'r', kind: 'review', title: 'Fundamental Rights', topicId: 'polity.fr' }), card({})];
        expect(nextTopicOf({ cards, pack })).toMatchObject({ kind: 'review', topicId: 'polity.fr', examShortName: 'UPSC' });
    });
    it('maps a new topic to continue and skips tasks and locked cards', () => {
        const cards = [card({ kind: 'task', examId: null, topicId: null, taskId: 't' }), card({ locked: true, topicId: 'a' }), card({ topicId: 'b' })];
        expect(nextTopicOf({ cards, pack })).toMatchObject({ kind: 'continue', topicId: 'b' });
    });
    it('is null with no exam or no cards', () => {
        expect(nextTopicOf({ cards: [], pack })).toBeNull();
        expect(nextTopicOf({ cards: [card({})], pack: null })).toBeNull();
    });
});
