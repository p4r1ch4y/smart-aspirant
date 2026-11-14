'use client';

import Link from 'next/link';
import { useGeminiKey } from '@/services/ai/useGeminiKey';

/** Shown where AI is used, so a missing key is never silent. */
export default function AiStatusNotice() {
    const { hasKey } = useGeminiKey();
    if (hasKey) return null;
    return (
        <div role="note" className="mb-4 flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            <span className="material-symbols-outlined text-[20px]">info</span>
            <p className="flex-1">
                AI planning is off, so starter plans are used instead. Add your own free Gemini key to turn it on.
                Your key stays in this browser; we never see it.
            </p>
            <Link href="/settings#ai" className="font-semibold underline whitespace-nowrap">Add key</Link>
        </div>
    );
}
