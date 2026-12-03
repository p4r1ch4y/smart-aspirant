import { describe, expect, it } from 'vitest';
import { buildEmbedUrl, isValidPlaylistId, isValidVideoId, parseYouTubeUrl, thumbnailUrl, watchUrl } from '@/utils/youtube';

const ID = 'dQw4w9WgXcQ';
const LIST = 'PLbpi6ZahtOH6Blw3RGYpWkSByi_T7Rygb';

describe('parseYouTubeUrl', () => {
    it('reads watch, short, embed and shorts links', () => {
        expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}`).v).toBe(ID);
        expect(parseYouTubeUrl(`https://m.youtube.com/watch?v=${ID}`).v).toBe(ID);
        expect(parseYouTubeUrl(`https://music.youtube.com/watch?v=${ID}`).v).toBe(ID);
        expect(parseYouTubeUrl(`https://youtu.be/${ID}?t=5`).v).toBe(ID);
        expect(parseYouTubeUrl(`https://www.youtube.com/embed/${ID}`).v).toBe(ID);
        expect(parseYouTubeUrl(`https://www.youtube.com/shorts/${ID}`).v).toBe(ID);
    });
    it('reads playlist ids', () => {
        expect(parseYouTubeUrl(`https://www.youtube.com/playlist?list=${LIST}`)).toEqual({ v: null, list: LIST });
    });
    it('accepts a raw video id', () => {
        expect(parseYouTubeUrl(`  ${ID} `)).toEqual({ v: ID, list: null });
    });
    it('rejects other hosts and look-alikes', () => {
        expect(parseYouTubeUrl(`https://evil.com/watch?v=${ID}`)).toEqual({ v: null, list: null });
        expect(parseYouTubeUrl(`https://youtube.com.evil.com/watch?v=${ID}`)).toEqual({ v: null, list: null });
        expect(parseYouTubeUrl(`javascript:alert(1)//${ID}`)).toEqual({ v: null, list: null });
    });
    it('rejects malformed ids', () => {
        expect(parseYouTubeUrl('https://www.youtube.com/watch?v=short').v).toBeNull();
        expect(parseYouTubeUrl('https://www.youtube.com/watch?v=abc/../../xyz').v).toBeNull();
        expect(parseYouTubeUrl('https://www.youtube.com/playlist?list=bad%20id').list).toBeNull();
        expect(parseYouTubeUrl('not a url')).toEqual({ v: null, list: null });
    });
});

describe('id validators', () => {
    it('enforces length and charset', () => {
        expect(isValidVideoId(ID)).toBe(true);
        expect(isValidVideoId(`${ID}x`)).toBe(false);
        expect(isValidVideoId(undefined)).toBe(false);
        expect(isValidPlaylistId(LIST)).toBe(true);
        expect(isValidPlaylistId('short')).toBe(false);
        expect(isValidPlaylistId('a'.repeat(65))).toBe(false);
        expect(isValidPlaylistId('abc&x=1abcdef')).toBe(false);
    });
});

describe('buildEmbedUrl', () => {
    it('uses the nocookie host', () => {
        expect(buildEmbedUrl({ videoId: ID })).toBe(`https://www.youtube-nocookie.com/embed/${ID}?rel=0`);
        expect(buildEmbedUrl({ videoId: '', playlistId: LIST })).toBe(`https://www.youtube-nocookie.com/embed/videoseries?list=${LIST}`);
    });
    it('returns null for invalid stored ids', () => {
        expect(buildEmbedUrl({ videoId: '"><script>' })).toBeNull();
        expect(buildEmbedUrl({ videoId: ID, playlistId: 'x&y' })).toBeNull();
        expect(buildEmbedUrl({})).toBeNull();
    });
    it('adds autoplay only when asked (click to play)', () => {
        expect(buildEmbedUrl({ videoId: ID }, { autoplay: true })).toBe(`https://www.youtube-nocookie.com/embed/${ID}?rel=0&autoplay=1&playsinline=1`);
        expect(buildEmbedUrl({ playlistId: LIST }, { autoplay: true })).toBe(
            `https://www.youtube-nocookie.com/embed/videoseries?list=${LIST}&autoplay=1&playsinline=1`,
        );
        expect(buildEmbedUrl({ videoId: 'bad' }, { autoplay: true })).toBeNull();
    });
});

describe('watchUrl', () => {
    it('links valid ids and refuses anything else', () => {
        expect(watchUrl(ID)).toBe(`https://www.youtube.com/watch?v=${ID}`);
        expect(watchUrl('javascript:x')).toBeNull();
        expect(thumbnailUrl('../../x')).toBeNull();
    });
});
