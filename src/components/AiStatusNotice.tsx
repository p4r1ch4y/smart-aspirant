'use client';

import { useState } from 'react';
import { Button, Icon } from '@/design-kit/ui';
import { AiKeyTestModal } from '@/components/settings/AiKeyTestModal';
import { useGeminiKey } from '@/services/ai/useGeminiKey';

/** Shown where AI is used, so a missing key is never silent. */
export default function AiStatusNotice() {
    const { hasKey } = useGeminiKey();
    const [testOpen, setTestOpen] = useState(false);

    return (
        <>
            {!hasKey ? (
                // Solid surface so it stays readable on both the app background and the planner's dark panel.
                <div role="note" className="mb-4 flex flex-col gap-3 rounded-control border border-warning/50 bg-surface px-4 py-3 text-sm text-text sm:flex-row sm:items-center">
                    <Icon name="info" className="text-2xl text-warning" />
                    <p className="flex-1">
                        AI planning is off, so starter plans are used instead. Add your own free Gemini key to turn it on.
                        Your key stays in this browser; we never see it.
                    </p>
                    <div className="flex flex-wrap gap-2 self-start sm:self-auto">
                        <Button icon="bolt" onClick={() => setTestOpen(true)}>Test &amp; add key</Button>
                        <Button href="/settings#ai" variant="secondary">Settings</Button>
                    </div>
                </div>
            ) : null}
            <AiKeyTestModal open={testOpen} onClose={() => setTestOpen(false)} />
        </>
    );
}
