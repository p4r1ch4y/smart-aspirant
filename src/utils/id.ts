/**
 * Random v4 UUID that works everywhere the app runs.
 *
 * `crypto.randomUUID` exists only in secure contexts (HTTPS or localhost). Opening the app over
 * plain HTTP on a LAN address (http://192.168.x.x:3000, a phone testing a dev machine) leaves it
 * undefined, and onboarding failed with "crypto.randomUUID is not a function" (2026-12-06).
 * `crypto.getRandomValues` is available in insecure contexts too, so it is the fallback.
 */
export function newId(): string {
    const c = globalThis.crypto;
    if (typeof c?.randomUUID === 'function') return c.randomUUID();
    const b = new Uint8Array(16);
    c.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40; // version 4
    b[8] = (b[8] & 0x3f) | 0x80; // RFC 4122 variant
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
