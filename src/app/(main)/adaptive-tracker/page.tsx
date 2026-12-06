import { Suspense } from 'react';
import { PlannerScreen } from '@/components/planner/PlannerScreen';

export default function AdaptiveTrackerPage() {
    return (
        <Suspense fallback={<p className="py-10 text-center text-muted">Loading your planner...</p>}>
            <PlannerScreen />
        </Suspense>
    );
}
