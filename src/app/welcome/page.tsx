'use client';

import { Wizard } from '@/components/onboarding/Wizard';

export default function WelcomePage() {
    return (
        <div className="h-full min-w-0 flex-1 overflow-y-auto bg-bg">
            <Wizard />
        </div>
    );
}
