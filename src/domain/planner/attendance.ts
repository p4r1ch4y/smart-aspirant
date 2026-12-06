// Pure helpers for the course attendance calendar.
import type { CourseAttendance } from '@/db/types';
import { toLocalDateKey } from '@/utils/date';
export type AttendanceStatus = CourseAttendance['status'];
/** Status by day for one course. */
export function statusByDay(rows: readonly CourseAttendance[], courseId: string): Map<string, AttendanceStatus> {
    const out = new Map<string, AttendanceStatus>();
    for (const r of rows) if (r.courseId === courseId && r.deletedAt === null) out.set(r.dateKey, r.status);
    return out;
}
export interface MonthCell {
    dateKey: string;
    day: number;
    status: AttendanceStatus | null;
}
/** Weeks (Monday first) of one month; days outside the month are null. `month` is 0 to 11. */
export function monthGrid(year: number, month: number, statuses: ReadonlyMap<string, AttendanceStatus>): (MonthCell | null)[][] {
    const first = new Date(year, month, 1);
    const count = new Date(year, month + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const cells: (MonthCell | null)[] = Array.from({ length: lead }, () => null);
    for (let day = 1; day <= count; day++) {
        const dateKey = toLocalDateKey(new Date(year, month, day));
        cells.push({ dateKey, day, status: statuses.get(dateKey) ?? null });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: (MonthCell | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
}
export interface MonthSummary {
    attended: number;
    missed: number;
    marked: number;
    /** Whole percent of marked days that were attended; null when nothing is marked. */
    percent: number | null;
}
export function summarize(statuses: ReadonlyMap<string, AttendanceStatus>, year: number, month: number): MonthSummary {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    let attended = 0;
    let missed = 0;
    for (const [key, s] of statuses) {
        if (!key.startsWith(prefix)) continue;
        if (s === 'attended') attended++;
        else missed++;
    }
    const marked = attended + missed;
    return { attended, missed, marked, percent: marked ? Math.round((attended / marked) * 100) : null };
}
