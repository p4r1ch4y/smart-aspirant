import { describe, expect, it } from 'vitest';
import {
    RECOMMENDED_TALKS,
    TALK_THEMES,
    formatTalkLength,
    lengthRangeMinutes,
    nextUnwatched,
    sanitizeWatched,
    themeOf,
} from '@/data/videos/recommendedTalks';
import { STUDY_TIPS } from '@/data/studyTips';
import { buildEmbedUrl, isValidVideoId, thumbnailUrl, watchUrl } from '@/utils/youtube';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('RECOMMENDED_TALKS data', () => {
    it('has unique slug ids and unique, valid video ids', () => {
        const ids = RECOMMENDED_TALKS.map((t) => t.id);
        const videos = RECOMMENDED_TALKS.map((t) => t.videoId);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(videos).size).toBe(videos.length);
        for (const t of RECOMMENDED_TALKS) {
            expect(t.id).toMatch(SLUG);
            expect(isValidVideoId(t.videoId), t.id).toBe(true);
        }
    });

    it('fills every field a card needs and uses known themes', () => {
        const themes = new Set(TALK_THEMES.map((t) => t.id));
        for (const t of RECOMMENDED_TALKS) {
            expect(themes.has(t.theme), t.id).toBe(true);
            expect(t.title.trim().length, t.id).toBeGreaterThan(0);
            expect(t.speaker.trim().length, t.id).toBeGreaterThan(0);
            expect(t.why.trim().length, t.id).toBeGreaterThan(20);
            expect(Number.isInteger(t.lengthSeconds) && t.lengthSeconds > 0, t.id).toBe(true);
        }
    });

    it('builds privacy-enhanced embed and watch links for every talk', () => {
        for (const t of RECOMMENDED_TALKS) {
            expect(buildEmbedUrl({ videoId: t.videoId }, { autoplay: true })).toBe(
                `https://www.youtube-nocookie.com/embed/${t.videoId}?rel=0&autoplay=1&playsinline=1`,
            );
            expect(watchUrl(t.videoId)).toBe(`https://www.youtube.com/watch?v=${t.videoId}`);
            expect(thumbnailUrl(t.videoId)).toBe(`https://i.ytimg.com/vi/${t.videoId}/maxresdefault.jpg`);
        }
    });

    it('only links to YouTube for "more from" speakers', () => {
        for (const t of RECOMMENDED_TALKS) {
            if (!t.moreFrom) continue;
            expect(new URL(t.moreFrom.url).hostname, t.id).toBe('www.youtube.com');
        }
    });

    it('uses no em or en dashes in user-facing text', () => {
        for (const t of RECOMMENDED_TALKS) {
            for (const text of [t.title, t.why, t.note ?? '', t.speaker, t.moreFrom?.label ?? '']) {
                expect(text, t.id).not.toMatch(/[\u2013\u2014]/);
            }
        }
    });

    it('every theme has at least one talk', () => {
        for (const theme of TALK_THEMES) {
            expect(RECOMMENDED_TALKS.some((t) => t.theme === theme.id), theme.id).toBe(true);
        }
    });
});

describe('talk helpers', () => {
    it('formats lengths', () => {
        expect(formatTalkLength(328)).toBe('5 min');
        expect(formatTalkLength(10)).toBe('1 min');
    });

    it('reports the shortest and longest talk in minutes', () => {
        const [a, b] = RECOMMENDED_TALKS;
        expect(lengthRangeMinutes([])).toEqual([0, 0]);
        expect(lengthRangeMinutes([{ ...a, lengthSeconds: 328 }, { ...b, lengthSeconds: 1319 }])).toEqual([5, 22]);
        const [lo, hi] = lengthRangeMinutes(RECOMMENDED_TALKS);
        expect(lo).toBeLessThanOrEqual(hi);
        expect(lo).toBeGreaterThan(0);
    });

    it('keeps only known watched ids, once, in list order', () => {
        const [a, b] = RECOMMENDED_TALKS;
        expect(sanitizeWatched([b.id, 'nope', a.id, b.id, 42, null])).toEqual([a.id, b.id]);
        expect(sanitizeWatched('oops')).toEqual([]);
        expect(sanitizeWatched(undefined)).toEqual([]);
    });

    it('suggests the first unwatched talk, or null when all are watched', () => {
        expect(nextUnwatched([])?.id).toBe(RECOMMENDED_TALKS[0].id);
        expect(nextUnwatched([RECOMMENDED_TALKS[0].id])?.id).toBe(RECOMMENDED_TALKS[1].id);
        expect(nextUnwatched(RECOMMENDED_TALKS.map((t) => t.id))).toBeNull();
    });

    it('falls back to the first theme for an unknown id', () => {
        expect(themeOf('nope' as never)).toBe(TALK_THEMES[0]);
    });
});

describe('100 wants exercise', () => {
    it('exists so the talks page link resolves', () => {
        expect(STUDY_TIPS.some((t) => t.id === 'hundred-wants')).toBe(true);
    });
});
