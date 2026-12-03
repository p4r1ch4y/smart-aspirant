import { describe, expect, it } from 'vitest';
import { GEMINI_API_ORIGIN, YOUTUBE_EMBED_ORIGIN, buildCsp, securityHeaders, supabaseOrigins } from '@/utils/securityHeaders';
import { isAllowedSupabaseUrl } from '@/services/supabase';

const directive = (csp: string, name: string) =>
    csp
        .split('; ')
        .find((d) => d.startsWith(`${name} `))
        ?.split(' ')
        .slice(1) ?? [];

describe('Content-Security-Policy', () => {
    const prod = buildCsp({ dev: false });

    it('allows only the origins the app really uses', () => {
        expect(directive(prod, 'default-src')).toEqual(["'self'"]);
        expect(directive(prod, 'connect-src')).toEqual(["'self'", GEMINI_API_ORIGIN, 'https://*.supabase.co', 'wss://*.supabase.co']);
        expect(directive(prod, 'frame-src')).toEqual([YOUTUBE_EMBED_ORIGIN]);
        expect(directive(prod, 'font-src')).toEqual(["'self'"]);
        expect(directive(prod, 'img-src')).toEqual(["'self'", 'data:', 'blob:']);
    });

    it('locks down plugins, base URL, forms and framing', () => {
        expect(directive(prod, 'object-src')).toEqual(["'none'"]);
        expect(directive(prod, 'base-uri')).toEqual(["'self'"]);
        expect(directive(prod, 'form-action')).toEqual(["'self'"]);
        expect(directive(prod, 'frame-ancestors')).toEqual(["'none'"]);
    });

    it('never allows eval in production, only in development', () => {
        expect(directive(prod, 'script-src')).not.toContain("'unsafe-eval'");
        const dev = buildCsp({ dev: true });
        expect(directive(dev, 'script-src')).toContain("'unsafe-eval'");
        expect(directive(dev, 'connect-src')).toContain('ws:');
    });

    it('adds a custom https Supabase origin, once', () => {
        const csp = buildCsp({ dev: false, supabaseUrl: 'https://db.example.org/rest/v1' });
        expect(directive(csp, 'connect-src')).toEqual(expect.arrayContaining(['https://db.example.org', 'wss://db.example.org']));
        const dup = buildCsp({ dev: false, supabaseUrl: 'https://abc.supabase.co' });
        const connect = directive(dup, 'connect-src');
        expect(connect.length).toBe(new Set(connect).size);
    });
});

describe('supabaseOrigins', () => {
    it('ignores missing, invalid, http and credentialed URLs', () => {
        expect(supabaseOrigins(undefined)).toEqual([]);
        expect(supabaseOrigins('not a url')).toEqual([]);
        expect(supabaseOrigins('http://abc.supabase.co')).toEqual([]);
        expect(supabaseOrigins('https://user:pw@abc.supabase.co')).toEqual([]);
        expect(supabaseOrigins("https://abc.supabase.co'; script-src *")).toEqual([]);
    });
});

describe('securityHeaders', () => {
    it('sends the full set', () => {
        const keys = securityHeaders({ dev: false }).map((h) => h.key);
        expect(keys).toEqual([
            'Content-Security-Policy',
            'X-Content-Type-Options',
            'Referrer-Policy',
            'X-Frame-Options',
            'Cross-Origin-Opener-Policy',
            'Strict-Transport-Security',
            'Permissions-Policy',
        ]);
    });
});

describe('isAllowedSupabaseUrl', () => {
    it('accepts https supabase.co projects and the deployment URL only', () => {
        expect(isAllowedSupabaseUrl('https://abcd.supabase.co', undefined)).toBe(true);
        expect(isAllowedSupabaseUrl('https://db.example.org', 'https://db.example.org')).toBe(true);
        expect(isAllowedSupabaseUrl('https://evil.example', 'https://db.example.org')).toBe(false);
        expect(isAllowedSupabaseUrl('http://abcd.supabase.co', undefined)).toBe(false);
        expect(isAllowedSupabaseUrl('https://supabase.co.evil.example', undefined)).toBe(false);
        expect(isAllowedSupabaseUrl('https://user:pw@abcd.supabase.co', undefined)).toBe(false);
        expect(isAllowedSupabaseUrl('javascript:alert(1)', undefined)).toBe(false);
    });
});
