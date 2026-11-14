'use client';

import React from 'react';

export default function OptimizationInsightCard() {
    return (
        <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col md:flex-row gap-6 relative overflow-hidden group">
            {/* Gradient background decorative element */}
            <div className="absolute top-0 right-0 w-2/3 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none"></div>

            <div className="flex-1 flex flex-col gap-4 z-10">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="material-symbols-outlined text-yellow-500">lightbulb</span>
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Smart Insight</span>
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Optimize Your Morning Schedule</h3>
                    <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                        Based on your data, your peak retention time is between <span className="text-gray-900 dark:text-white font-semibold">6:00 AM and 9:00 AM</span>.
                        We recommend scheduling difficult subjects like History or Polity during this window for maximum efficiency.
                    </p>
                </div>
                <button className="mt-2 w-fit px-5 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-medium rounded-lg hover:opacity-90 transition-opacity">
                    Adjust Schedule
                </button>
            </div>

            <div
                className="w-full md:w-48 aspect-video md:aspect-square bg-cover bg-center rounded-lg shadow-inner flex-shrink-0"
                data-alt="Abstract visualization of brain synapses glowing or a sun rising over a clock"
                style={{ backgroundImage: 'url("https://lh3.googleusercontent.com/aida-public/AB6AXuB4RHyYXTebrDTznFAHy8uZWjhIrVbOBrcLMFLap1oDc929VlNtUaZzVEPUzCfavfoL0xd4hOuOdfy-IBCQTu_zpBluz5wd4LMcT8iOFvTgUdVWn9i3OW7rPs1m-naEzMpX7ouiNYW8qRXlnq1ChXVPm1c8feM6bhC5vMOu0orU92SuRNQAlTrglLwH0-0eBwZnVZEgacjDQ7V1BeSJt9Mc_1V120-ArDx4OFUYmgQTuqi3rM92piwyEZK5Adh4Sv0yc6jdEOsaI-GO")' }}
            ></div>
        </div>
    );
}
