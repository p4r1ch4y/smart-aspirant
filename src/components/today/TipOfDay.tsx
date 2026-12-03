'use client';

import { useMemo } from 'react';
import { STUDY_TIPS } from '@/data/studyTips';
import { useSetting } from '@/db/hooks';
import { setSetting } from '@/db/repo';
import { ContextualTip } from '@/components/study-techniques/ContextualTip';

interface TipOfDayProps {
    dateKey: string;
}

export function TipOfDay({ dateKey }: TipOfDayProps) {
    const showDaily = useSetting<boolean>('tips.showDaily', true);
    const dismissedDay = useSetting<string | null>('tips.dismissedDay', null);
    const tip = useMemo(() => {
        if (STUDY_TIPS.length === 0) return null;
        const dayNumber = parseInt(dateKey.replace(/-/g, ''), 10);
        return STUDY_TIPS[dayNumber % STUDY_TIPS.length];
    }, [dateKey]);

    if (!tip || showDaily === undefined || dismissedDay === undefined) return null;
    if (showDaily === false || dismissedDay === dateKey) return null;

    return (
        <section aria-label="Study technique of the day">
            <ContextualTip tip={tip} variant="compact" onDismiss={() => void setSetting('tips.dismissedDay', dateKey)} />
        </section>
    );
}
