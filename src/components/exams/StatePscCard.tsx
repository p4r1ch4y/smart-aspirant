'use client';

import { useState } from 'react';
import { createCustomExam } from '@/db';
import { Button, Card, CardHeader, useToast } from '@/design-kit/ui';
import { CustomExamSheet } from './CustomExamSheet';
import { ExamEditorSheet, type ExamEditorTarget } from './ExamEditorSheet';

export function StatePscCard() {
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [review, setReview] = useState<ExamEditorTarget | null>(null);
    return (
        <Card>
            <CardHeader title="State PSC & custom exams" />
            <p className="text-base text-text">
                Add any State PSC, certification, or custom exam. With your Gemini key, draft a syllabus and exam pattern
                with AI, then review it before saving.
            </p>
            <p className="mt-2 text-sm text-muted">You can also add or edit your own syllabus topics at any time.</p>
            <div className="mt-4">
                <Button variant="secondary" icon="add" onClick={() => setOpen(true)}>Create a custom exam</Button>
            </div>
            <CustomExamSheet
                open={open}
                onClose={() => setOpen(false)}
                onSubmit={async (name, date, opts) => {
                    const created = await createCustomExam({ name, date });
                    if (opts?.researchWithAi) setReview(created);
                    toast.show(`${name} added to your exams.`, 'success');
                }}
            />
            {review && !open ? <ExamEditorSheet {...review} mode="research" onClose={() => setReview(null)} /> : null}
        </Card>
    );
}
