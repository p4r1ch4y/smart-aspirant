'use client';

import React, { useState, useEffect } from 'react';

const TARGET_DATE = new Date('2026-05-25T09:00:00'); // Estimated UPSC Prelims 2026

export default function CountdownCard() {
    const [timeLeft, setTimeLeft] = useState<{ days: number, label: string } | null>(null);

    useEffect(() => {
        const calculateTimeLeft = () => {
            const difference = +TARGET_DATE - +new Date();
            if (difference > 0) {
                return {
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    label: 'Days left' // simplified for now
                };
            } else {
                return { days: 0, label: 'Exam Day!' };
            }
        };

        setTimeLeft(calculateTimeLeft());
        const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 60000); // Update every minute

        return () => clearInterval(timer);
    }, []);

    if (!timeLeft) return null; // Hydration safe

    return (
        <div className="lg:col-span-3 bg-primary rounded-2xl p-6 shadow-lg shadow-primary/20 flex flex-col justify-between text-white relative overflow-hidden">
            <div className="absolute -bottom-10 -right-10 text-white/10 rotate-12">
                <span className="material-symbols-outlined text-[150px]">timer</span>
            </div>
            <div>
                <div className="flex justify-between items-start">
                    <p className="font-medium text-blue-100 text-sm uppercase tracking-wider">Upcoming Exam</p>
                    <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-semibold backdrop-blur-sm">Prelims</span>
                </div>
                <h3 className="text-xl font-bold mt-2">UPSC CSE 2026</h3>
            </div>
            <div className="mt-6 z-10">
                <div className="flex items-end gap-2">
                    <span className="text-5xl font-black">{timeLeft.days}</span>
                    <span className="text-lg font-medium mb-2 opacity-90">{timeLeft.label}</span>
                </div>
                <p className="text-sm text-blue-100 mt-1">May 25, 2026</p>
            </div>
        </div>
    );
}
