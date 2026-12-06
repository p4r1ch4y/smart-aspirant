'use client';
import { useLive } from './hooks';
import { getPlannerDay, listAttendance, listCourses, listHabits, listPlannerDaysFrom, listPlannerTasks } from './plannerRepo';
import type { CourseAttendance, CourseRecord, Habit, PlannerDay, PlannerTask } from './types';

/** All live planner tasks (Today, Backlog, finished). Undefined while loading. */
export function usePlannerTasks(): PlannerTask[] | undefined {
    return useLive(listPlannerTasks, []);
}

/** Planner state for one day: null when nothing is stored yet, undefined while loading. */
export function usePlannerDay(dateKey: string): PlannerDay | null | undefined {
    return useLive(() => getPlannerDay(dateKey), [dateKey]);
}

export function useHabits(): Habit[] | undefined {
    return useLive(listHabits, []);
}

export function useCourses(): CourseRecord[] | undefined {
    return useLive(listCourses, []);
}

export function useAttendance(): CourseAttendance[] | undefined {
    return useLive(listAttendance, []);
}

/** Planner day rows (done derived cards) from `fromKey` on. */
export function usePlannerDaysFrom(fromKey: string): PlannerDay[] | undefined {
    return useLive(() => listPlannerDaysFrom(fromKey), [fromKey]);
}
