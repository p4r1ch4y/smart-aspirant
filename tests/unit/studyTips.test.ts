import { describe, expect, it } from 'vitest';
import { STUDY_TIPS } from '@/data/studyTips';
import { TIP_IDS } from '@/components/wellness/engine';
import { describeNudge } from '@/components/wellness/content';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('STUDY_TIPS', () => {
    it('has unique ids that are valid slugs', () => {
        const ids = STUDY_TIPS.map((t) => t.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(SLUG);
    });
});

describe('wellness nudge links', () => {
    it('point at existing study technique ids', () => {
        const ids = new Set(STUDY_TIPS.map((t) => t.id));
        const nudges = [
            { kind: 'pomodoro-break' as const, longBreak: true },
            { kind: 'pomodoro-break' as const, longBreak: false },
            ...TIP_IDS.map((tipId) => ({ kind: 'method-tip' as const, tipId })),
        ];
        let checked = 0;
        for (const n of nudges) {
            const href = describeNudge(n).link?.href;
            const match = href?.match(/^\/study-techniques\?tip=(.+)$/);
            expect(match, `bad link ${href}`).not.toBeNull();
            expect(ids.has(match![1])).toBe(true);
            checked++;
        }
        expect(checked).toBe(nudges.length);
    });
});
