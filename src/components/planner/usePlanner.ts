'use client';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/design-kit/ui';
import { rollForward } from '@/db';
import { toLocalDateKey } from '@/utils/date';
import { useTodayPlan } from './useTodayPlan';

/**
 * Planner state for the screen: the shared Today plan for the current local day, a day key that follows
 * midnight and returning to the tab, and `run`, which reports a failed action as a toast instead of throwing.
 */
export function usePlanner() {
    const [todayKey, setTodayKey] = useState(() => toLocalDateKey());
    const toast = useToast();
    useEffect(() => {
        const sync = () => {
            const key = toLocalDateKey();
            setTodayKey(prev => (prev === key ? prev : key));
            void rollForward(key).catch(() => undefined);
        };
        sync();
        const onVisible = () => {
            if (document.visibilityState === 'visible') sync();
        };
        document.addEventListener('visibilitychange', onVisible);
        // Catches midnight while the tab stays open and visible.
        const timer = setInterval(() => {
            if (toLocalDateKey() !== todayKey) sync();
        }, 60_000);
        return () => {
            document.removeEventListener('visibilitychange', onVisible);
            clearInterval(timer);
        };
    }, [todayKey]);
    const plan = useTodayPlan(todayKey);
    const run = useCallback(
        async (fn: () => Promise<unknown>, success?: string): Promise<boolean> => {
            try {
                await fn();
                if (success) toast.show(success, 'success');
                return true;
            } catch (e) {
                toast.show(e instanceof Error ? e.message : 'That did not work. Try again.', 'danger');
                return false;
            }
        },
        [toast],
    );
    return { todayKey, plan, run };
}
export type PlannerApi = ReturnType<typeof usePlanner>;
