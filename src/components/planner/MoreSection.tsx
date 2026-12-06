'use client';
import { useState } from 'react';
import { INPUT_CLASS } from '@/components/exams/ui';
import { Button, Card, IconButton } from '@/design-kit/ui';
import { addCourse, addHabit, deleteCourse, deleteHabit, setHabitDay, useCourses, useHabits } from '@/db';
import type { PlannerApi } from './usePlanner';
import { HabitGrid } from './HabitGrid';

/** Habits and courses. Optional extras kept below the week. */
export function MoreSection({ todayKey, run }: { todayKey: string; run: PlannerApi['run'] }) {
    const habits = useHabits();
    const courses = useCourses();
    const [habit, setHabit] = useState('');
    const [course, setCourse] = useState('');
    const [schedule, setSchedule] = useState('');
    return (
        <Card className="flex flex-col gap-5">
            <section aria-labelledby="pl-habits" className="flex flex-col gap-3">
                <h2 id="pl-habits" className="text-xl font-bold leading-7 text-text">Habits</h2>
                {habits?.length ? (
                    habits.map(h => (
                        <HabitGrid
                            key={h.id}
                            habit={h}
                            todayKey={todayKey}
                            onToggle={(x, key, done) => void run(() => setHabitDay(x.id, key, done))}
                            onDelete={x => void run(() => deleteHabit(x.id), 'Habit removed')}
                        />
                    ))
                ) : (
                    <p className="text-base text-muted">Track a small daily habit, like reading the editorial.</p>
                )}
                <form
                    className="flex gap-2"
                    onSubmit={e => {
                        e.preventDefault();
                        if (!habit.trim()) return;
                        void run(() => addHabit({ name: habit })).then(ok => ok && setHabit(''));
                    }}
                >
                    <input aria-label="New habit" placeholder="New habit" className={INPUT_CLASS} value={habit} onChange={e => setHabit(e.target.value)} maxLength={60} />
                    <Button type="submit" variant="secondary" disabled={!habit.trim()}>Add</Button>
                </form>
            </section>
            <section aria-labelledby="pl-courses" className="flex flex-col gap-3 border-t border-border pt-4">
                <h2 id="pl-courses" className="text-xl font-bold leading-7 text-text">Courses</h2>
                {courses?.length ? (
                    <ul className="flex flex-col divide-y divide-border">
                        {courses.map(c => (
                            <li key={c.id} className="flex min-h-14 items-center gap-2 py-1">
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-base font-medium text-text">{c.name}</p>
                                    {c.schedule ? <p className="truncate text-sm text-muted">{c.schedule}</p> : null}
                                </div>
                                <IconButton icon="delete" aria-label={`Delete course ${c.name}`} onClick={() => void run(() => deleteCourse(c.id), 'Course removed')} />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-base text-muted">Add a class or coaching batch with its timing.</p>
                )}
                <form
                    className="flex flex-col gap-2 sm:flex-row"
                    onSubmit={e => {
                        e.preventDefault();
                        if (!course.trim()) return;
                        void run(() => addCourse({ name: course.trim(), schedule: schedule.trim() })).then(ok => {
                            if (ok) {
                                setCourse('');
                                setSchedule('');
                            }
                        });
                    }}
                >
                    <input aria-label="Course name" placeholder="Course name" className={INPUT_CLASS} value={course} onChange={e => setCourse(e.target.value)} maxLength={80} />
                    <input aria-label="Schedule" placeholder="Mon, Wed 6 pm" className={INPUT_CLASS} value={schedule} onChange={e => setSchedule(e.target.value)} maxLength={80} />
                    <Button type="submit" variant="secondary" disabled={!course.trim()}>Add</Button>
                </form>
            </section>
        </Card>
    );
}
