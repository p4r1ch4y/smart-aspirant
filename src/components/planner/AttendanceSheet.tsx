'use client';
import { useState } from 'react';
import { Icon, IconButton, Sheet, cx } from '@/design-kit/ui';
import type { CourseAttendance, CourseRecord } from '@/db/types';
import { monthGrid, statusByDay, summarize } from '@/domain/planner/attendance';
import { parseLocalDateKey } from '@/utils/date';
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Monthly attendance calendar for one course. Marks use an icon and a word, never colour alone. */
export function AttendanceSheet({ course, rows, todayKey, onClose }: {
    course: CourseRecord | null;
    rows: CourseAttendance[];
    todayKey: string;
    onClose: () => void;
}) {
    return (
        <Sheet open={course !== null} onClose={onClose} title={course ? `${course.name}: attendance` : 'Attendance'}>
            {course ? <Month course={course} rows={rows} todayKey={todayKey} /> : null}
        </Sheet>
    );
}
function Month({ course, rows, todayKey }: { course: CourseRecord; rows: CourseAttendance[]; todayKey: string }) {
    const today = parseLocalDateKey(todayKey) ?? new Date();
    const [ym, setYm] = useState({ year: today.getFullYear(), month: today.getMonth() });
    const statuses = statusByDay(rows, course.id);
    const grid = monthGrid(ym.year, ym.month, statuses);
    const sum = summarize(statuses, ym.year, ym.month);
    const shift = (delta: number) => setYm(({ year, month }) => {
        const d = new Date(year, month + delta, 1);
        return { year: d.getFullYear(), month: d.getMonth() };
    });
    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
                <IconButton icon="chevron_left" aria-label="Previous month" onClick={() => shift(-1)} />
                <h3 className="text-base font-bold text-text" aria-live="polite">{MONTHS[ym.month]} {ym.year}</h3>
                <IconButton icon="chevron_right" aria-label="Next month" onClick={() => shift(1)} />
            </div>
            <p className="text-base text-muted">
                {sum.marked
                    ? `Attended ${sum.attended} of ${sum.marked} marked days (${sum.percent}%). Missed ${sum.missed}.`
                    : 'No days marked this month.'}
            </p>
            <div className="flex flex-col gap-1" role="table" aria-label={`${MONTHS[ym.month]} ${ym.year}`}>
                <div className="grid grid-cols-7 gap-1" role="row">
                    {WEEKDAYS.map((l, i) => <span key={i} role="columnheader" className="text-center text-xs font-semibold text-muted">{l}</span>)}
                </div>
                {grid.map((week, wi) => (
                    <div key={wi} className="grid grid-cols-7 gap-1" role="row">
                        {week.map((cell, ci) => cell ? (
                            <div
                                key={cell.dateKey}
                                role="cell"
                                aria-label={`${cell.day} ${MONTHS[ym.month]}: ${cell.status ?? 'not marked'}`}
                                className={cx(
                                    'flex min-h-11 flex-col items-center justify-center rounded-control border text-sm',
                                    cell.status === 'attended' && 'border-success bg-surface-2 font-semibold text-text',
                                    cell.status === 'missed' && 'border-danger bg-surface-2 font-semibold text-text',
                                    cell.status === null && 'border-border bg-surface text-muted',
                                    cell.dateKey === todayKey && 'outline outline-2 -outline-offset-2 outline-primary',
                                )}
                            >
                                <span>{cell.day}</span>
                                {cell.status ? (
                                    <Icon name={cell.status === 'attended' ? 'check' : 'close'} className={cx('text-base', cell.status === 'attended' ? 'text-success' : 'text-danger')} />
                                ) : null}
                            </div>
                        ) : <span key={ci} role="cell" aria-hidden="true" className="min-h-11" />)}
                    </div>
                ))}
            </div>
            <p className="flex items-center gap-4 text-sm text-muted">
                <span className="flex items-center gap-1"><Icon name="check" className="text-base text-success" /> Attended</span>
                <span className="flex items-center gap-1"><Icon name="close" className="text-base text-danger" /> Missed</span>
            </p>
        </div>
    );
}
