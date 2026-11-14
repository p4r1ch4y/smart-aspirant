'use client';

import { SyllabusScreen } from '@/components/syllabus/SyllabusScreen';

export default function SyllabusPage() {
    return (
        <div className="space-y-5">
            <h1 className="text-3xl font-extrabold lg:text-4xl">Syllabus</h1>
            <SyllabusScreen />
        </div>
    );
}
