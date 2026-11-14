'use client';

import { useState } from 'react';
import { createCustomExam } from '@/db';
import { Button, Card, CardHeader, useToast } from '@/design-kit/ui';
import { CustomExamSheet } from './CustomExamSheet';

export function StatePscCard() {
    const toast = useToast();
    const [open, setOpen] = useState(false);
    return (
        <Card>
            <CardHeader title="State PSC exams" />
            <p className="text-base text-text">
                State exams are researched live from official sources, using your own Gemini key, with a
                confidence score on every fact. This is coming in the next update.
            </p>
            <p className="mt-2 text-sm text-muted">Until then, you can create a custom exam with your own name and date.</p>
            <div className="mt-4">
                <Button variant="secondary" icon="add" onClick={() => setOpen(true)}>Create a custom exam</Button>
            </div>
            <CustomExamSheet
                open={open}
                onClose={() => setOpen(false)}
                onSubmit={async (name, date) => {
                    await createCustomExam({ name, date });
                    toast.show(`${name} added to your exams.`, 'success');
                }}
            />
        </Card>
    );
}
