'use client';

import { Suspense } from 'react';
import { StudyTechniquesScreen } from '@/components/study-techniques/StudyTechniquesScreen';

export default function StudyTechniquesPage() {
    return (
        <Suspense fallback={null}>
            <StudyTechniquesScreen />
        </Suspense>
    );
}
