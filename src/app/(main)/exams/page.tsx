'use client';

import { CatalogSection } from '@/components/exams/CatalogSection';
import { MyExams } from '@/components/exams/MyExams';
import { StatePscCard } from '@/components/exams/StatePscCard';

export default function ExamsPage() {
    return (
        <div className="space-y-8">
            <header>
                <h1 className="text-3xl font-extrabold text-text">Exams</h1>
                <p className="text-base text-muted">Prepare for more than one exam. The first one in your list has top priority.</p>
            </header>
            <MyExams />
            <CatalogSection />
            <StatePscCard />
        </div>
    );
}
