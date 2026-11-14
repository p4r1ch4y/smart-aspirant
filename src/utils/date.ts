// Calendar-day helpers that use the user's local timezone.
// `toISOString()` is UTC, so in India (UTC+5:30) anything logged before
// 05:30 would land on the previous day. Use these helpers for every day key.

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as `YYYY-MM-DD`. */
export function toLocalDateKey(date: Date = new Date()): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses `YYYY-MM-DD` as local midnight. Returns null for anything else. */
export function parseLocalDateKey(key: string): Date | null {
    const m = DATE_KEY.exec(key);
    if (!m) return null;
    const [, y, mo, d] = m.map(Number);
    const date = new Date(y, mo - 1, d);
    // Reject rollovers such as 2026-02-31.
    if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
    return date;
}

/** Whole calendar days from `fromKey` to `toKey` (negative if `toKey` is earlier). */
export function daysBetweenKeys(fromKey: string, toKey: string): number | null {
    const from = parseLocalDateKey(fromKey);
    const to = parseLocalDateKey(toKey);
    if (!from || !to) return null;
    // Use UTC of the calendar dates so DST shifts cannot add or drop an hour.
    const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((utcTo - utcFrom) / 86_400_000);
}
