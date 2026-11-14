#!/usr/bin/env node
/**
 * Link checker for the curated resource catalog and exam packs.
 *
 * Usage: node scripts/check-links.mjs
 *
 * Reads src/data/resources/catalog.json (resources[].url) and every pack in
 * src/data/exams/packs/*.json (sources[].url and cycles[].sources[].url), fetches each
 * URL (6 at a time, 25 s timeout, redirects followed, browser-like User-Agent, no
 * personal data) and prints a table: status, url, id.
 *
 * Exit code 1 if any URL returns 404/410, fails DNS, or refuses the connection.
 * 403 and 429 are reported as "blocked to scripts" and do not fail the run.
 * Other problems (timeouts, TLS errors, 5xx) are reported but do not fail the run.
 * Requires Node 22+, no dependencies.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const CONCURRENCY = 6;
const TIMEOUT_MS = 25_000;

const readJson = p => JSON.parse(readFileSync(p, 'utf8'));
const items = []; // { url, id }

const catalog = readJson(join(root, 'src/data/resources/catalog.json'));
for (const r of catalog.resources ?? []) items.push({ url: r.url, id: `resource:${r.id}` });

const packDir = join(root, 'src/data/exams/packs');
for (const f of readdirSync(packDir).filter(n => n.endsWith('.json')).sort()) {
    const pack = readJson(join(packDir, f));
    const name = f.replace(/\.json$/, '');
    for (const s of pack.sources ?? []) if (s?.url) items.push({ url: s.url, id: `pack:${name}` });
    for (const c of pack.cycles ?? []) {
        for (const s of c.sources ?? []) if (s?.url) items.push({ url: s.url, id: `pack:${name}:${c.id ?? c.year ?? 'cycle'}` });
    }
}

async function request(url, method) {
    const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'User-Agent': UA, Accept: 'text/html,application/pdf,*/*;q=0.8' },
    });
    try { await res.body?.cancel(); } catch { /* ignore */ }
    return res.status;
}

async function check(url) {
    try {
        let code = await request(url, 'HEAD');
        // Some servers reject HEAD; retry with GET before judging.
        if (code >= 400) code = await request(url, 'GET');
        return { code };
    } catch (e) {
        const cause = e?.cause?.code ?? e?.code ?? '';
        const msg = `${cause} ${e?.message ?? e}`;
        if (e?.name === 'TimeoutError') return { error: 'TIMEOUT', level: 'warn' };
        if (cause === 'ENOTFOUND' || cause === 'EAI_AGAIN') return { error: 'DNS failure', level: 'fail' };
        if (cause === 'ECONNREFUSED') return { error: 'connection refused', level: 'fail' };
        if (/CERT|TLS|SSL/i.test(msg)) return { error: 'TLS error', level: 'warn' };
        return { error: cause || 'ERROR', level: 'warn' };
    }
}

function classify(r) {
    if (r.error) return { label: r.error, level: r.level };
    const c = r.code;
    if (c === 404 || c === 410) return { label: String(c), level: 'fail' };
    if (c === 403 || c === 429) return { label: `${c} blocked to scripts`, level: 'blocked' };
    if (c >= 200 && c < 400) return { label: String(c), level: 'ok' };
    return { label: String(c), level: 'warn' };
}

const results = new Array(items.length);
let next = 0;
async function worker() {
    while (next < items.length) {
        const i = next++;
        results[i] = classify(await check(items[i].url));
    }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const counts = { ok: 0, blocked: 0, warn: 0, fail: 0 };
const lines = items.map((it, i) => {
    const r = results[i];
    counts[r.level]++;
    return `${r.label.padEnd(24)} ${it.url}  ${it.id}${r.level === 'fail' ? '  <-- FAIL' : ''}`;
});
console.log(`${'STATUS'.padEnd(24)} URL  ID`);
console.log(lines.join('\n'));
console.log(`\nChecked ${items.length}: ${counts.ok} ok, ${counts.blocked} blocked to scripts, ${counts.warn} warn (timeout/TLS/other), ${counts.fail} failed`);
process.exit(counts.fail > 0 ? 1 : 0);
