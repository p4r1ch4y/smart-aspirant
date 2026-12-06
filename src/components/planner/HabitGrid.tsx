'use client';
import type { Habit } from '@/db/types';
import { lastNDays } from '@/domain/planner/habits';
import { parseLocalDateKey } from '@/utils/date';
import { FOCUS_RING, IconButton, cx } from '@/design-kit/ui';

const DAYS = 7;
const LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Last seven days of one habit, ending today. Each day is a 44 px toggle. */
export function HabitGrid({ habit, todayKey, onToggle, onDelete }: {
    habit: Habit;
    todayKey: string;
    onToggle: (habit: Habit, dateKey: string, done: boolean) => void;
    onDelete: (habit: Habit) => void;
}) {
    return (
        <div className="flex flex-col gap-1">
            <div className="flex min-h-11 items-center justify-between gap-2">
                <p className="min-w-0 truncate text-base font-medium text-text">{habit.name}</p>
                <IconButton icon="delete" aria-label={`Delete habit ${habit.name}`} onClick={() => onDelete(habit)} />
            </div>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={`${habit.name}, last ${DAYS} days`}>
                {lastNDays(todayKey, DAYS).map(key => {
                    const done = habit.history.includes(key);
                    const date = parseLocalDateKey(key);
                    const isToday = key === todayKey;
                    return (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={done}
                            aria-label={`${habit.name}, ${key}${isToday ? ' (today)' : ''}`}
                            onClick={() => onToggle(habit, key, !done)}
                            className={cx(
                                'flex min-h-11 flex-col items-center justify-center rounded-control border text-xs font-semibold transition-colors',
                                done ? 'border-primary bg-primary text-on-primary' : 'border-border bg-surface-2 text-muted hover:text-text',
                                isToday && !done && 'border-primary',
                                FOCUS_RING,
                            )}
                        >
                            <span>{date ? LETTER[date.getDay()] : ''}</span>
                            <span>{date ? date.getDate() : ''}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
