'use client';

import React from 'react';

const METHODS = [
    {
        id: 'pomodoro',
        title: 'Pomodoro Technique',
        icon: 'timer',
        color: 'text-pink-500',
        bgColor: 'bg-pink-500/10',
        description: 'A time management method that uses a timer to break work into intervals, traditionally 25 minutes in length, separated by short breaks.',
        steps: [
            'Pick a task.',
            'Set a 25-minute timer.',
            'Work on your task until the time is up.',
            'Take a 5 minute break.',
            'Every 4 pomodoros, take a longer 15-30 minute break.'
        ]
    },
    {
        id: 'feynman',
        title: 'Feynman Technique',
        icon: 'psychology',
        color: 'text-indigo-500',
        bgColor: 'bg-indigo-500/10',
        description: 'A mental model to break down complex concepts and explain them in simple terms to ensure deep understanding.',
        steps: [
            'Choose a concept you want to learn.',
            'Explain it to a 12-year-old.',
            'Refine your explanation and simplify.',
            'Review and fill in the gaps.'
        ]
    },
    {
        id: 'active-recall',
        title: 'Active Recall',
        icon: 'quiz',
        color: 'text-orange-500',
        bgColor: 'bg-orange-500/10',
        description: 'A principle of efficient learning which claims the need to actively stimulate memory during the learning process.',
        steps: [
            'Study a topic.',
            'Close the book.',
            'Write down or say everything you remember.',
            'Check what you missed and review.'
        ]
    },
    {
        id: 'spaced-repetition',
        title: 'Spaced Repetition',
        icon: 'calendar_month',
        color: 'text-teal-500',
        bgColor: 'bg-teal-500/10',
        description: 'A learning technique that incorporates increasing intervals of time between subsequent review of previously learned material.',
        steps: [
            'Learn new material.',
            'Review after 1 day.',
            'Review after 3 days.',
            'Review after 1 week.',
            'Review after 1 month.'
        ]
    },
    {
        id: 'lozanov',
        title: 'Lozanov Method (Suggestopedia)',
        icon: 'music_note',
        color: 'text-violet-500',
        bgColor: 'bg-violet-500/10',
        description: 'A relaxed-learning approach developed by Bulgarian educator Georgi Lozanov: a calm setting, soft music and positive framing to lower stress while you review. Results vary between learners, so treat it as a way to review, not a shortcut.',
        steps: [
            'Settle into a quiet, comfortable spot.',
            'Play calm instrumental music at low volume.',
            'Read through your notes once, slowly and expressively.',
            'Read them again in a relaxed way, without stopping to memorise.',
            'Close with a short recap of what you now know.'
        ]
    },
    {
        id: 'pareto',
        title: 'Pareto Principle (80/20)',
        icon: 'trending_up',
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        description: 'Put your best hours into the topics that carry the most marks. Use the official syllabus and previous year papers to see what is asked most often.',
        steps: [
            'List the topics in your exam syllabus.',
            'Mark the ones that appear most often in previous papers.',
            'Study those first, in your freshest hours.',
            'Cover the rest in shorter revision blocks.'
        ]
    },
    {
        id: '20-20-20',
        title: '20-20-20 Eye Rule',
        icon: 'visibility',
        color: 'text-sky-500',
        bgColor: 'bg-sky-500/10',
        description: 'A common eye-care guideline for long screen sessions. Smart Aspirant can remind you gently; you can change this in Settings under Wellness.',
        steps: [
            'Every 20 minutes of screen time, pause.',
            'Look at something about 20 feet (6 metres) away.',
            'Keep looking for at least 20 seconds.',
            'Blink fully a few times, then carry on.'
        ]
    }
];

export default function MethodsPage() {
    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Smart Learning Methods</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Scientifically proven techniques to maximize your retention and efficiency.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {METHODS.map((method) => (
                    <div key={method.id} id={method.id} className="scroll-mt-20 bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 hover:shadow-lg transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                            <div className={`w-12 h-12 rounded-xl ${method.bgColor} ${method.color} flex items-center justify-center`}>
                                <span className="material-symbols-outlined text-2xl">{method.icon}</span>
                            </div>
                            <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Proven</span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{method.title}</h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-6 leading-relaxed">{method.description}</p>

                        <div className="bg-gray-50 dark:bg-black/20 rounded-lg p-4">
                            <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-3 uppercase text-xs tracking-wider opacity-70">How to use</h4>
                            <ol className="space-y-2">
                                {method.steps.map((step, idx) => (
                                    <li key={idx} className="flex gap-3 text-sm text-gray-600 dark:text-gray-300">
                                        <span className={`font-bold ${method.color}`}>{idx + 1}.</span>
                                        <span>{step}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-gradient-to-r from-primary/10 to-indigo-500/10 rounded-2xl p-8 text-center">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Ready to apply these?</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-lg mx-auto">Go to the Tracker to start a study session using the Pomodoro technique or schedule an Active Recall session.</p>
                <a href="/tracker" className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-6 rounded-lg transition-colors">
                    <span className="material-symbols-outlined">rocket_launch</span>
                    Open Tracker
                </a>
            </div>
        </div>
    );
}
