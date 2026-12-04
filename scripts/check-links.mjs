#!/usr/bin/env node
/**
 * Link checker for the curated resource catalog and exam packs.
 *
 * Usage: node scripts/check-links.mjs
 *
 * Reads src/data/resources/catalog.json (resources[].url), every pack in
 * src/data/exams/packs/*.json (sources[].url and cycles[].sources[].url), and plain https
 * string literals in every .ts/.tsx file under src/ (template URLs with ${...} are skipped). Each unique
 * URL is fetched once (6 at a time, 25 s timeout, redirects followed, browser-like
 * User-Agent, no personal data); network errors and timeouts get one retry, because many
 * government servers are slow or drop the first connection. Prints: status, url, ids.
 *
 * Exit code 1 if any URL returns 404/410, fails DNS, or refuses the connection.
 * 403 and 429 are reported as "blocked to scripts" and do not fail the run.
 * Other problems (timeouts, TLS errors, 5xx) are reported but do not fail the run:
 * open those in a real browser before changing anything (many work there).
 * Requires Node 22+, no dependencies.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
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

// Plain https literals in source files, e.g. hand-off targets and seeded links.
const SKIP_HOSTS = /^(?:www\.w3\.org|fonts\.googleapis\.com|fonts\.gstatic\.com|lh3\.googleusercontent\.com|generativelanguage\.googleapis\.com)$/;
function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p, out);
        else if (/\.(ts|tsx)$/.test(name)) out.push(p);
    }
    return out;
}
for (const file of walk(join(root, 'src'))) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/['"`](https:\/\/[^'"`\s]+)['"`]/g)) {
        const url = m[1];
        if (url.includes('${')) continue;
        let host;
        try { host = new URL(url).hostname; } catch { continue; }
        // Skip placeholders such as "https://..." and hosts we never link to.
        if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(host) || SKIP_HOSTS.test(host)) continue;
        items.push({ url, id: `code:${relative(root, file)}` });
    }
}

// One request per unique URL; every id that uses it is listed against the result.
const byUrl = new Map();
for (const it of items) {
    const ids = byUrl.get(it.url) ?? new Set();
    ids.add(it.id);
    byUrl.set(it.url, ids);
}
const unique = [...byUrl.entries()].map(([url, ids]) => ({ url, ids: [...ids] }));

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

const RETRYABLE = new Set(['TIMEOUT', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET', 'EAI_AGAIN']);

async function check(url) {
    const first = await checkOnce(url);
    if (first.error && RETRYABLE.has(first.error)) return checkOnce(url);
    return first;
}

async function checkOnce(url) {
    try {
        let code = await request(url, 'HEAD');
        // Some servers reject HEAD; retry with GET before judging.
        if (code >= 400) code = await request(url, 'GET');
        return { code };
    } catch (e) {
        const cause = e?.cause?.code ?? e?.code ?? '';
        const msg = `${cause} ${e?.message ?? e}`;
        if (e?.name === 'TimeoutError') return { error: 'TIMEOUT', level: 'warn' };
        if (cause === 'EAI_AGAIN') return { error: 'EAI_AGAIN', level: 'warn' };
        if (cause === 'ENOTFOUND') return { error: 'DNS failure', level: 'fail' };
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

const results = new Array(unique.length);
let next = 0;
async function worker() {
    while (next < unique.length) {
        const i = next++;
        results[i] = classify(await check(unique[i].url));
    }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const counts = { ok: 0, blocked: 0, warn: 0, fail: 0 };
const order = { fail: 0, warn: 1, blocked: 2, ok: 3 };
const lines = unique
    .map((it, i) => ({ it, r: results[i] }))
    .sort((a, b) => order[a.r.level] - order[b.r.level])
    .map(({ it, r }) => {
        counts[r.level]++;
        return `${r.label.padEnd(24)} ${it.url}  ${it.ids.join(', ')}${r.level === 'fail' ? '  <-- FAIL' : ''}`;
    });
console.log(`${'STATUS'.padEnd(24)} URL  IDS`);
console.log(lines.join('\n'));
console.log(`\nChecked ${unique.length} unique URLs (${items.length} references): ${counts.ok} ok, ${counts.blocked} blocked to scripts, ${counts.warn} warn (timeout/TLS/other), ${counts.fail} failed`);
process.exit(counts.fail > 0 ? 1 : 0);
