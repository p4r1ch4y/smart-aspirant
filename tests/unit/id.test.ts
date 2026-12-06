import { afterEach, describe, expect, it, vi } from 'vitest';
import { newId } from '@/utils/id';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => vi.unstubAllGlobals());

describe('newId', () => {
    it('uses crypto.randomUUID when the page is a secure context', () => {
        expect(newId()).toMatch(V4);
    });

    // Regression, 2026-12-06: onboarding on a phone over http://192.168.0.104:3000 failed with
    // "crypto.randomUUID is not a function" (randomUUID exists only on HTTPS and localhost).
    it('still makes unique v4 ids without randomUUID (plain HTTP on a LAN address)', () => {
        const real = globalThis.crypto;
        vi.stubGlobal('crypto', { getRandomValues: (a: Uint8Array) => real.getRandomValues(a) });
        expect((globalThis.crypto as Crypto).randomUUID).toBeUndefined();
        const ids = new Set(Array.from({ length: 500 }, () => newId()));
        expect(ids.size).toBe(500);
        for (const id of ids) expect(id).toMatch(V4);
    });
});

describe('app code never calls crypto.randomUUID directly', () => {
    it('routes every id through newId', async () => {
        const { execSync } = await import('node:child_process');
        const hits = execSync("grep -rln 'crypto.randomUUID' src || true", { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
        expect(hits).toEqual(['src/utils/id.ts']);
    });
});
