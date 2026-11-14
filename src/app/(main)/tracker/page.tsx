'use client';

import { Suspense } from 'react';
import { FocusScreen } from '@/components/focus/FocusScreen';

export default function TrackerPage() {
    return (
        <Suspense fallback={<p className="py-10 text-center text-muted">Loading...</p>}>
            <FocusScreen />
        </Suspense>
    );
}
