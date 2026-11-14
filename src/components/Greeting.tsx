'use client';

import { useEffect, useState } from 'react';
import { useTracker } from '@/context/TrackerContext';

export function greetingFor(hour: number): string {
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 22) return 'Good evening';
    return 'Burning the midnight oil';
}

export default function Greeting() {
    const { state } = useTracker();
    // Computed after mount: the page is prerendered, so server time is meaningless here.
    const [hour, setHour] = useState<number | null>(null);

    useEffect(() => {
        const update = () => setHour(new Date().getHours());
        update();
        const timer = setInterval(update, 60_000);
        return () => clearInterval(timer);
    }, []);

    const name = state.userProfile?.name?.trim().split(/\s+/)[0] || 'Aspirant';
    return (
        <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            {hour === null ? 'Welcome' : greetingFor(hour)}, {name}
        </h2>
    );
}
