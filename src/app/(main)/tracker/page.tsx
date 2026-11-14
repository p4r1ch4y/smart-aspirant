'use client';

import React, { useState, useEffect } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { v4 as uuidv4 } from 'uuid';
import { TaskStatus } from '@/types/tracker';
import WeeklyHoursChart from '@/components/WeeklyHoursChart';
import OptimizationInsightCard from '@/components/OptimizationInsightCard';
import { toLocalDateKey } from '@/utils/date';

const SUBJECTS = ['Polity', 'History', 'Geography', 'Economy', 'Environment', 'Science & Tech', 'Ethics', 'CSAT', 'Current Affairs'];

export default function TrackerPage() {
    const { state, updateState } = useTracker();
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
    const [topic, setTopic] = useState('');

    // Timer Logic
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isTimerRunning) {
            interval = setInterval(() => {
                setElapsedSeconds(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning]);

    const formatTime = (totalSeconds: number) => {
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    };

    const handleSaveSession = (fromTo: 'TIMER' | 'MANUAL', manualDurationMinutes?: number) => {
        const duration = fromTo === 'TIMER' ? Math.floor(elapsedSeconds / 60) : manualDurationMinutes || 0;

        if (duration < 1) {
            alert("Session too short to record (minimum 1 minute).");
            return;
        }

        const newTask = {
            id: uuidv4(),
            title: `Study Session: ${topic || 'General Revision'}`,
            description: `Logged via Simple Tracker (${fromTo})`,
            durationMinutes: duration,
            status: TaskStatus.COMPLETED,
            type: 'CORE' as const,
            subject: selectedSubject,
            topic: topic || 'Self Study',
            confidence: 3,
            notes: ''
        };

        // Logic to append to history (today)
        const todayStr = toLocalDateKey();
        const historyCopy = [...state.history];
        const todayIndex = historyCopy.findIndex(d => d.id === todayStr);

        if (todayIndex >= 0) {
            historyCopy[todayIndex] = {
                ...historyCopy[todayIndex],
                tasks: [...historyCopy[todayIndex].tasks, newTask]
            };
        } else {
            historyCopy.push({
                id: todayStr,
                date: new Date().toISOString(),
                tasks: [newTask],
                energyLevel: 'MEDIUM'
            });
        }

        // Update Context
        updateState({
            history: historyCopy,
            userProfile: state.userProfile ? {
                ...state.userProfile,
                xp: (state.userProfile.xp || 0) + (duration * 2) // 2 XP per minute
            } : null
        });

        // Reset
        setElapsedSeconds(0);
        setIsTimerRunning(false);
        setTopic('');
        alert(`Logged ${duration} minutes for ${selectedSubject}!`);
    };

    const [manualMinutes, setManualMinutes] = useState('');

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Learning Tracker</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Track your hours, build consistency.</p>
                </div>
                {/* Stats Summary */}
                <div className="flex gap-4">
                    <div className="bg-surface-light dark:bg-surface-dark px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-center">
                        <div className="text-xs text-gray-500 uppercase font-bold">Today</div>
                        <div className="text-xl font-bold text-primary">
                            {state.history.find(d => d.id === toLocalDateKey())?.tasks.reduce((acc, t) => acc + t.durationMinutes, 0) || 0}m
                        </div>
                    </div>
                    <div className="bg-surface-light dark:bg-surface-dark px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-800 text-center">
                        <div className="text-xs text-gray-500 uppercase font-bold">Total XP</div>
                        <div className="text-xl font-bold text-amber-500">{state.userProfile?.xp || 0}</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* TIMER CARD */}
                <div className="bg-surface-light dark:bg-surface-dark rounded-2xl p-8 border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col items-center justify-center text-center">
                    <div className="mb-6">
                        <span className="material-symbols-outlined text-4xl text-primary bg-primary/10 p-4 rounded-full">timer</span>
                        <h3 className="text-xl font-bold mt-4 text-gray-900 dark:text-white">Focus Timer</h3>
                    </div>

                    <div className="text-6xl font-mono font-bold text-gray-900 dark:text-white tracking-wider mb-8 tabular-nums">
                        {formatTime(elapsedSeconds)}
                    </div>

                    <div className="w-full max-w-sm space-y-4">
                        <select
                            value={selectedSubject}
                            onChange={(e) => setSelectedSubject(e.target.value)}
                            className="w-full p-3 rounded-lg bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary outline-none"
                            disabled={isTimerRunning}
                        >
                            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <input
                            type="text"
                            placeholder="What are you studying? (Topic)"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full p-3 rounded-lg bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary outline-none"
                            disabled={isTimerRunning}
                        />

                        {!isTimerRunning ? (
                            <button
                                onClick={() => setIsTimerRunning(true)}
                                className="w-full py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
                            >
                                <span className="material-symbols-outlined">play_arrow</span> Start Session
                            </button>
                        ) : (
                            <button
                                onClick={() => handleSaveSession('TIMER')}
                                className="w-full py-4 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-red-500/30 flex items-center justify-center gap-2"
                            >
                                <span className="material-symbols-outlined">stop</span> Stop &amp; Save
                            </button>
                        )}
                    </div>
                </div>

                {/* MANUAL LOG CARD */}
                <div className="bg-surface-light dark:bg-surface-dark rounded-2xl p-8 border border-gray-200 dark:border-gray-800 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <span className="material-symbols-outlined text-2xl text-gray-400">edit_note</span>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Manual Entry</h3>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Subject</label>
                            <select
                                value={selectedSubject}
                                onChange={(e) => setSelectedSubject(e.target.value)}
                                className="w-full p-3 rounded-lg bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white outline-none"
                            >
                                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Topic</label>
                            <input
                                type="text"
                                placeholder="e.g. Mughal Architecture"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                className="w-full p-3 rounded-lg bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Duration (Minutes)</label>
                            <input
                                type="number"
                                placeholder="60"
                                value={manualMinutes}
                                onChange={(e) => setManualMinutes(e.target.value)}
                                className="w-full p-3 rounded-lg bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white outline-none"
                            />
                        </div>

                        <button
                            onClick={() => {
                                handleSaveSession('MANUAL', parseInt(manualMinutes));
                                setManualMinutes('');
                            }}
                            className="w-full py-3 bg-gray-900 dark:bg-white dark:text-black text-white font-bold rounded-lg hover:opacity-90 transition-opacity"
                        >
                            Log Entry
                        </button>
                    </div>
                </div>
            </div>


            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Charts & Insights */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    <WeeklyHoursChart />
                    <OptimizationInsightCard />
                </div>

                {/* Right Column: History */}
                <div className="flex flex-col gap-6">
                    <div className="bg-surface-light dark:bg-surface-dark rounded-2xl p-6 border border-gray-200 dark:border-gray-800">
                        <h3 className="font-bold text-gray-900 dark:text-white mb-4">Recent Logs</h3>
                        <div className="space-y-3">
                            {state.history.flatMap(d => d.tasks)
                                .filter(t => t.status === 'COMPLETED')
                                .sort((a, b) => -1) // Reverse logic would require timestamps, relying on append order roughly
                                .slice(0, 5).map((task, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black/20 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                                                {task.subject.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-semibold text-sm text-gray-900 dark:text-white">{task.subject}</div>
                                                <div className="text-xs text-gray-500">{task.title}</div>
                                            </div>
                                        </div>
                                        <div className="text-sm font-mono font-medium text-gray-600 dark:text-gray-400">
                                            {task.durationMinutes}m
                                        </div>
                                    </div>
                                ))}
                            {state.history.flatMap(d => d.tasks).filter(t => t.status === 'COMPLETED').length === 0 && (
                                <div className="text-center text-gray-500 py-4 italic text-sm">No sessions logged yet. Start the timer!</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
