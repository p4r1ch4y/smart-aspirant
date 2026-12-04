/**
 * YouTube id validation and embed URLs, shared by the personal video library and the
 * recommended talks. Ids are validated before they reach an iframe src, because imported
 * backups and pasted links can hold anything.
 */

const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'music.youtube.com']);
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;

export const isValidVideoId = (id: unknown): id is string => typeof id === 'string' && VIDEO_ID_RE.test(id);
export const isValidPlaylistId = (id: unknown): id is string => typeof id === 'string' && PLAYLIST_ID_RE.test(id);

/** Extracts validated ids from a YouTube URL or a raw 11 character video id. Anything else yields nulls. */
export const parseYouTubeUrl = (input: string): { v: string | null; list: string | null } => {
    const text = (input ?? '').trim();
    if (isValidVideoId(text)) return { v: text, list: null };
    try {
        const u = new URL(text);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return { v: null, list: null };
        if (!YT_HOSTS.has(u.hostname.toLowerCase())) return { v: null, list: null };
        let v: string | null = u.searchParams.get('v');
        if (u.hostname.toLowerCase() === 'youtu.be') v = u.pathname.split('/')[1] ?? null;
        else if (!v) {
            const m = /^\/(?:embed|shorts|live)\/([^/]+)/.exec(u.pathname);
            v = m ? m[1] : null;
        }
        const list = u.searchParams.get('list');
        return { v: isValidVideoId(v) ? v : null, list: isValidPlaylistId(list) ? list : null };
    } catch {
        return { v: null, list: null };
    }
};

/** Privacy-enhanced mode: YouTube sets no tracking cookies until the viewer plays the video. */
const EMBED_BASE = 'https://www.youtube-nocookie.com/embed/';

/**
 * Builds the embed URL, or null when the ids are not valid.
 * autoplay is for click-to-play: the iframe is only mounted after the user pressed play,
 * so starting playback straight away is what they asked for.
 */
export const buildEmbedUrl = (
    video: { videoId?: string; playlistId?: string },
    opts: { autoplay?: boolean } = {},
): string | null => {
    const extra = opts.autoplay ? '&autoplay=1&playsinline=1' : '';
    if (video.playlistId) {
        if (!isValidPlaylistId(video.playlistId)) return null;
        return `${EMBED_BASE}videoseries?list=${encodeURIComponent(video.playlistId)}${extra}`;
    }
    if (!isValidVideoId(video.videoId)) return null;
    return `${EMBED_BASE}${encodeURIComponent(video.videoId)}?rel=0${extra}`;
};

/** Link to the normal YouTube watch page, or null for an invalid id. */
export const watchUrl = (videoId: string): string | null =>
    isValidVideoId(videoId) ? `https://www.youtube.com/watch?v=${videoId}` : null;

/**
 * Full size (1280x720) thumbnail. Every curated talk has one (checked 2026-12-03); smaller
 * copies come from Next's image optimizer, which needs i.ytimg.com in images.remotePatterns.
 */
export const thumbnailUrl = (videoId: string): string | null =>
    isValidVideoId(videoId) ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` : null;
