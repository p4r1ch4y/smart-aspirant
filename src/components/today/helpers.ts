import { computeStreak } from '@/db/hooks';
import { daysBetweenKeys, parseLocalDateKey, toLocalDateKey } from '@/utils/date';

export function greetingFor(hour: number): string {
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 22) return 'Good evening';
    return 'Burning the midnight oil';
}

export function firstName(...candidates: Array<string | null | undefined>): string {
    for (const c of candidates) {
        const n = typeof c === 'string' ? c.trim().split(/\s+/)[0] : '';
        if (n) return n;
    }
    return 'Aspirant';
}

/** Whole days until dateKey (0 = today). Null when the key is invalid. */
export function daysLeft(dateKey: string, todayKey: string): number | null {
    return daysBetweenKeys(todayKey, dateKey);
}

/** Day key (YYYY-MM-DD, local) of a legacy DayPlan, from its id or date. Null if unknown. */
export function planDayKey(plan: { id?: string; date?: string } | null | undefined): string | null {
    if (!plan) return null;
    for (const raw of [plan.id, plan.date]) {
        if (typeof raw !== 'string') continue;
        const head = raw.slice(0, 10);
        if (parseLocalDateKey(head)) return head;
        const t = Date.parse(raw);
        if (!Number.isNaN(t)) return toLocalDateKey(new Date(t));
    }
    return null;
}

export interface MinimalPlan {
    id?: string;
    date?: string;
    tasks: Array<{ status: string; durationMinutes: number }>;
}

/** Finished planner tasks grouped by the local day they were done, shaped like the old day plans. */
export function plansFromTasks(
    tasks: ReadonlyArray<{ status: string; doneAt: number | null; minutes: number }>,
): MinimalPlan[] {
    const byDay = new Map<string, MinimalPlan>();
    for (const t of tasks) {
        if (t.status !== 'done' || t.doneAt === null) continue;
        const key = toLocalDateKey(new Date(t.doneAt));
        const plan = byDay.get(key) ?? { id: key, tasks: [] };
        plan.tasks.push({ status: 'COMPLETED', durationMinutes: t.minutes });
        byDay.set(key, plan);
    }
    return [...byDay.values()];
}

/** Last `count` local day keys ending at todayKey, oldest first. */
export function lastDayKeys(todayKey: string, count = 7): string[] {
    const base = parseLocalDateKey(todayKey) ?? new Date();
    const out: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
        out.push(toLocalDateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() - i)));
    }
    return out;
}

export interface DayMinutes {
    key: string;
    minutes: number;
    isToday: boolean;
    label: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mon 12 Nov" */
export function dayLabel(key: string): string {
    const d = parseLocalDateKey(key);
    return d ? `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` : key;
}

/**
 * Minutes per local day: logged sessions plus COMPLETED legacy planner tasks.
 * A plan appearing in both history and currentDayPlan is counted once (current wins).
 */
export function weeklyMinutes(
    todayKey: string,
    sessions: ReadonlyArray<{ dateKey: string; minutes: number; source?: string }>,
    plans: ReadonlyArray<MinimalPlan | null | undefined>,
    count = 7,
): DayMinutes[] {
    const keys = lastDayKeys(todayKey, count);
    const totals = new Map<string, number>(keys.map(k => [k, 0]));
    const plannerSessionDays = new Set<string>();
    for (const s of sessions) {
        if (totals.has(s.dateKey) && Number.isFinite(s.minutes)) {
            totals.set(s.dateKey, totals.get(s.dateKey)! + s.minutes);
            if (s.source === 'planner') plannerSessionDays.add(s.dateKey);
        }
    }
    const seen = new Set<string>();
    // Later entries win, so callers pass [...history, currentDayPlan].
    for (const plan of [...plans].reverse()) {
        const key = planDayKey(plan);
        if (!plan || !key || seen.has(key)) continue;
        seen.add(key);
        if (!totals.has(key) || plannerSessionDays.has(key)) continue;
        const mins = plan.tasks
            .filter(t => t.status === 'COMPLETED' && Number.isFinite(t.durationMinutes))
            .reduce((sum, t) => sum + t.durationMinutes, 0);
        totals.set(key, totals.get(key)! + mins);
    }
    return keys.map(key => ({ key, minutes: totals.get(key) ?? 0, isToday: key === todayKey, label: dayLabel(key) }));
}

/** Today's total study minutes across Focus sessions and completed Planner tasks (without double-counting). */
export function unifiedTodayMinutes(
    todayKey: string,
    sessions: ReadonlyArray<{ dateKey: string; minutes: number; source?: string }>,
    plans: ReadonlyArray<MinimalPlan | null | undefined>,
): number {
    return weeklyMinutes(todayKey, sessions, plans, 1)[0]?.minutes ?? 0;
}

/** Unified streak across Focus sessions (>= 1 min) and Planner days with completed tasks. */
export function unifiedStreak(
    todayKey: string,
    sessions: ReadonlyArray<{ dateKey: string; minutes: number }>,
    plans: ReadonlyArray<MinimalPlan | null | undefined>,
): number {
    const active = new Set<string>();
    for (const s of sessions) {
        if (s.minutes >= 1 && s.dateKey <= todayKey) active.add(s.dateKey);
    }
    for (const plan of plans) {
        const key = planDayKey(plan);
        if (!plan || !key || key > todayKey) continue;
        if (plan.tasks.some(t => t.status === 'COMPLETED')) active.add(key);
    }
    return computeStreak(active, todayKey);
}

/** Bar height percent (0 for empty days; at least 6 for non-empty so it stays visible). */
export function barPercent(minutes: number, max: number): number {
    if (minutes <= 0 || max <= 0) return 0;
    return Math.max(6, Math.round((minutes / max) * 100));
}

export function formatMinutes(m: number): string {
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h} h ${r} min` : `${h} h`;
}

export function dayOfYear(d: Date): number {
    const start = new Date(d.getFullYear(), 0, 0);
    const diff = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start.getTime();
    return Math.round(diff / 86_400_000);
}

/** Deterministic pick for a given day. */
export function pickByDay<T>(items: readonly T[], d: Date): T | null {
    if (items.length === 0) return null;
    return items[(dayOfYear(d) - 1) % items.length];
}
