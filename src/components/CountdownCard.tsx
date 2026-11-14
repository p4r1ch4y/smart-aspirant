'use client';

import React, { useEffect, useState } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { Countdown, getCountdown, isValidExamTarget } from '@/utils/countdown';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';

const formatDate = (key: string) =>
    parseLocalDateKey(key)?.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) ?? key;

export default function CountdownCard() {
    const { state, updateState, isInitialized } = useTracker();
    const target = state.examTarget;
    const [countdown, setCountdown] = useState<Countdown | null>(null);
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isInitialized) return;
        const tick = () => setCountdown(getCountdown(target));
        tick();
        const timer = setInterval(tick, 60_000);
        return () => clearInterval(timer);
    }, [target, isInitialized]);

    const startEditing = () => {
        setName(target?.name ?? '');
        setDate('');
        setError(null);
        setEditing(true);
    };

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        const next = { name: name.trim(), date };
        if (!isValidExamTarget(next)) {
            setError('Enter the exam name and a valid date.');
            return;
        }
        if (getCountdown(next).status === 'past') {
            setError('That date has already passed. Pick your next exam date.');
            return;
        }
        updateState({ examTarget: next });
        setEditing(false);
    };

    if (!countdown) return <div className="lg:col-span-3 bg-primary rounded-2xl p-6 min-h-[220px]" aria-busy="true" />;

    const needsDate = countdown.status === 'unset' || countdown.status === 'past';
    const showForm = editing || needsDate;

    return (
        <div className="lg:col-span-3 bg-primary rounded-2xl p-6 shadow-lg shadow-primary/20 flex flex-col justify-between text-white relative overflow-hidden">
            <div className="absolute -bottom-10 -right-10 text-white/10 rotate-12 pointer-events-none">
                <span className="material-symbols-outlined text-[150px]">timer</span>
            </div>
            <div className="z-10">
                <div className="flex justify-between items-start gap-2">
                    <p className="font-medium text-blue-100 text-sm uppercase tracking-wider">Upcoming Exam</p>
                    {!showForm && (
                        <button onClick={startEditing} className="text-xs underline text-blue-100 hover:text-white">Change</button>
                    )}
                </div>
                {target && !showForm && <h3 className="text-xl font-bold mt-2 break-words">{target.name}</h3>}
                {countdown.status === 'past' && target && (
                    <p className="text-sm text-blue-100 mt-2">
                        {target.name} was on {formatDate(target.date)}. When is your next attempt?
                    </p>
                )}
                {countdown.status === 'unset' && (
                    <p className="text-sm text-blue-100 mt-2">Set your exam and date to start the countdown.</p>
                )}
            </div>

            {showForm ? (
                <form onSubmit={save} className="mt-4 z-10 flex flex-col gap-2">
                    <label className="sr-only" htmlFor="exam-name">Exam name</label>
                    <input
                        id="exam-name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        maxLength={120}
                        placeholder="e.g. UPSC CSE Prelims 2027"
                        className="rounded-lg px-3 py-2 text-sm bg-white text-gray-900 placeholder-gray-500"
                    />
                    <label className="sr-only" htmlFor="exam-date">Exam date</label>
                    <input
                        id="exam-date"
                        type="date"
                        value={date}
                        min={toLocalDateKey()}
                        onChange={e => setDate(e.target.value)}
                        className="rounded-lg px-3 py-2 text-sm bg-white text-gray-900"
                    />
                    {error && <p role="alert" className="text-xs text-white bg-red-600/60 rounded px-2 py-1">{error}</p>}
                    <div className="flex gap-2">
                        <button type="submit" className="flex-1 rounded-lg bg-white text-primary font-semibold text-sm py-2">Save</button>
                        {editing && !needsDate && (
                            <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-white/50 text-sm px-3">Cancel</button>
                        )}
                    </div>
                </form>
            ) : (
                <div className="mt-6 z-10">
                    {countdown.status === 'today' ? (
                        <span className="text-3xl font-black">Exam day. All the best!</span>
                    ) : countdown.status === 'upcoming' ? (
                        <div className="flex items-end gap-2">
                            <span className="text-5xl font-black">{countdown.days}</span>
                            <span className="text-lg font-medium mb-2 opacity-90">{countdown.days === 1 ? 'day left' : 'days left'}</span>
                        </div>
                    ) : null}
                    {target && <p className="text-sm text-blue-100 mt-1">{formatDate(target.date)}</p>}
                </div>
            )}
        </div>
    );
}
