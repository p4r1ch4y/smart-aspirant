import React from 'react';
import { TrackerProvider } from '@/context/TrackerContext';
import { AppShell } from '@/components/shell/AppShell';

export default function MainLayout({ children }: { children: React.ReactNode }) {
    return (
        <TrackerProvider>
            <AppShell>{children}</AppShell>
        </TrackerProvider>
    );
}
