'use client';
import type { ReactNode } from 'react';
import { ListRow } from '@/design-kit/ui';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
/**
 * Wraps an AI control. With a Gemini key it shows the control plus what is sent and where the key lives;
 * without one it explains how to turn AI on instead of showing a button that fails.
 */
export function AiGate({ sends, children }: { sends: string; children: ReactNode }) {
    const { hasKey } = useGeminiKey();
    if (!hasKey) {
        return (
            <div className="flex flex-col gap-1" data-ai-state="no-key">
                <ListRow
                    icon="key"
                    title="AI needs your Gemini key"
                    subtitle="Everything else here works without it. Add a key in Settings. Your key stays in this browser."
                    href="/settings#ai"
                />
            </div>
        );
    }
    return (
        <div className="flex flex-col gap-2" data-ai-state="ready">
            {children}
            <p className="text-sm text-muted">Runs only when you tap. Sends {sends}. Your key stays in this browser.</p>
        </div>
    );
}
