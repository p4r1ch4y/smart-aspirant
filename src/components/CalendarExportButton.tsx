'use client';

import React from 'react';
import { useTracker } from '@/context/TrackerContext';
import type { RoadmapItem } from '@/types/tracker';

// Legacy day-plan shape that older roadmap data may carry.
type LegacyRoadmapEntry = RoadmapItem & { day?: number; topics?: string[] };

export default function CalendarExportButton() {
    const { state } = useTracker();

    const handleExport = () => {
        if (!state.roadmap || state.roadmap.length === 0) {
            alert("No study plan generated yet! Visit the Adaptive Tracker to create one.");
            return;
        }

        let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//UPSC Dashboard//Study Plan//EN\n";

        // Iterate through day plans - simplification: assume roadmap items map to days starting from today or fixed dates?
        // The current data model might not have strict dates on roadmap items unless we mapped them.
        // Let's assume day 1 is today, day 2 tomorrow, etc. for the export.

        const today = new Date();

        state.roadmap.forEach((item, index) => {
            const dayPlan: LegacyRoadmapEntry = item;
            // Skip if no topics
            const topics = dayPlan.topics;
            if (!topics || topics.length === 0) return;

            const eventDate = new Date(today);
            eventDate.setDate(today.getDate() + index);

            const year = eventDate.getFullYear();
            const month = String(eventDate.getMonth() + 1).padStart(2, '0');
            const day = String(eventDate.getDate()).padStart(2, '0');
            const dateStr = `${year}${month}${day}`;

            topics.forEach((topic) => {
                icsContent += "BEGIN:VEVENT\n";
                // All day event for simplicity
                icsContent += `DTSTART;VALUE=DATE:${dateStr}\n`;
                icsContent += `DTEND;VALUE=DATE:${dateStr}\n`;
                icsContent += `SUMMARY:UPSC Study: ${topic}\n`;
                icsContent += `DESCRIPTION:Day ${dayPlan.day} of your study plan.\n`;
                icsContent += "END:VEVENT\n";
            });
        });

        icsContent += "END:VCALENDAR";

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'upsc_study_plan.ics');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-surface-dark-hover transition-colors text-gray-700 dark:text-gray-300"
            title="Download Study Plan as .ics file for Google Calendar/Outlook"
        >
            <span className="material-symbols-outlined text-[18px]">ios_share</span>
            <span className="hidden sm:inline">Export Plan</span>
        </button>
    );
}
