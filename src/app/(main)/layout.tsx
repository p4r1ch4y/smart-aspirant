import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import GlobalChat from '@/components/chat/GlobalChat';
import React from 'react';
import { TrackerProvider } from '@/context/TrackerContext';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <TrackerProvider>
            <div className="flex h-screen bg-background-light dark:bg-background-dark">
                <Sidebar />
                <div className="flex-1 flex flex-col h-full min-w-0">
                    <Header />
                    <main className="flex-1 overflow-y-auto bg-background-light dark:bg-background-dark p-4 md:p-8">
                        <div className="max-w-7xl mx-auto space-y-6">
                            {children}
                        </div>
                    </main>
                    <GlobalChat />
                </div>
            </div>
        </TrackerProvider>
    );
}
