/**
 * HTTP security headers for every route, built at config time by next.config.ts.
 * Plain relative imports only: next.config.ts loads this file before path aliases exist.
 *
 * Content-Security-Policy lists every origin the app talks to:
 * - Gemini API (the user's own key, called from the browser): generativelanguage.googleapis.com
 * - Supabase (optional account sync): *.supabase.co over https and wss, plus a custom
 *   NEXT_PUBLIC_SUPABASE_URL origin when one is configured
 * - YouTube player (recommended talks, only after the user presses play): youtube-nocookie.com
 * Fonts and images are served by the app itself (icon font self-hosted, thumbnails through
 * the image optimizer), so img-src and font-src stay on 'self'.
 *
 * script-src keeps 'unsafe-inline': pages are prerendered and Next.js inlines its bootstrap
 * scripts, and a nonce would force every page to render per request. The policy still blocks
 * scripts from any other origin, and connect-src limits where a script could send data.
 */

export interface SecurityHeaderOptions {
    /** Development needs eval for fast refresh and a websocket for hot reload. */
    dev: boolean;
    /** NEXT_PUBLIC_SUPABASE_URL, if set. Only https origins are added. */
    supabaseUrl?: string;
}

export const GEMINI_API_ORIGIN = 'https://generativelanguage.googleapis.com';
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

/** https origin and matching wss origin of a configured Supabase URL; [] for anything else. */
export function supabaseOrigins(url: string | undefined): string[] {
    if (!url) return [];
    try {
        const u = new URL(url);
        if (u.protocol !== 'https:' || u.username || u.password) return [];
        return [u.origin, `wss://${u.host}`];
    } catch {
        return [];
    }
}

export function buildCsp({ dev, supabaseUrl }: SecurityHeaderOptions): string {
    const connect = [
        "'self'",
        GEMINI_API_ORIGIN,
        'https://*.supabase.co',
        'wss://*.supabase.co',
        ...supabaseOrigins(supabaseUrl),
        ...(dev ? ['ws:'] : []),
    ];
    const directives: Array<[string, string[]]> = [
        ['default-src', ["'self'"]],
        ['script-src', ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])]],
        ['style-src', ["'self'", "'unsafe-inline'"]],
        ['img-src', ["'self'", 'data:', 'blob:']],
        ['font-src', ["'self'"]],
        ['connect-src', [...new Set(connect)]],
        ['frame-src', [YOUTUBE_EMBED_ORIGIN]],
        ['media-src', ["'self'"]],
        // canvas-confetti draws in a worker it creates from a blob: URL.
        ['worker-src', ["'self'", 'blob:']],
        ['manifest-src', ["'self'"]],
        ['object-src', ["'none'"]],
        ['base-uri', ["'self'"]],
        ['form-action', ["'self'"]],
        ['frame-ancestors', ["'none'"]],
    ];
    return directives.map(([name, values]) => `${name} ${values.join(' ')}`).join('; ');
}

export function securityHeaders(opts: SecurityHeaderOptions): Array<{ key: string; value: string }> {
    return [
        { key: 'Content-Security-Policy', value: buildCsp(opts) },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        // Keeps other sites from scripting this window through window.opener.
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        // Browsers ignore this over plain http (local testing); on https it pins the site to https.
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        },
    ];
}
