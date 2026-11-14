'use client';

import React from 'react';
import Link from 'next/link';

export default function TipsPage() {
    return (
        <div className="space-y-10 max-w-5xl mx-auto">
            <div className="text-center md:text-left">
                <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">Pro Tips &amp; Tools</h2>
                <p className="text-xl text-gray-500 dark:text-gray-400 mt-2">Supercharge your preparation with AI, smart tools, and the right mindset.</p>
            </div>

            {/* Section 0: Mindset & Body (Top Priority) */}
            <div className="bg-gradient-to-r from-orange-500/10 to-yellow-500/10 rounded-2xl p-8 border border-orange-200 dark:border-orange-900/30">
                <div className="flex items-start gap-6">
                    <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-full flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-3xl">self_improvement</span>
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Mind &amp; Body: The Foundation</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-bold text-orange-700 dark:text-orange-400 mb-2">Refresh the Mind</h4>
                                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                                    Your brain needs downtime to consolidate memory. Spend free time away from screens—walk in nature, meditate, or practice deep breathing. A refreshed mind retains 2x more information.
                                </p>
                            </div>
                            <div>
                                <h4 className="font-bold text-orange-700 dark:text-orange-400 mb-2">Train the Body</h4>
                                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                                    Physical fitness directly impacts confidence. A strong posture and steady breath are crucial for the Interview stage. 30 mins of daily exercise builds the stamina needed for 3-hour exam sit-downs.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Section 1: AI Power Guide (NotebookLM) */}
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center">
                        <span className="material-symbols-outlined">auto_awesome</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white">NotebookLM: Your AI Research Assistant</h3>
                        <a href="https://notebooklm.google/" target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-1">
                            Visit Website <span className="material-symbols-outlined text-[10px]">open_in_new</span>
                        </a>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="font-bold text-lg mb-2 text-gray-900 dark:text-white flex items-center gap-2">
                            <span className="material-symbols-outlined text-blue-500">upload_file</span> Importing Resources
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                            Don&apos;t just read PDFs. Upload your standard books, coaching notes, and current affairs PDFs into NotebookLM. It creates a secluded &quot;Brain&quot; that knows exactly what you uploaded and nothing else.
                        </p>
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded text-xs text-blue-700 dark:text-blue-300 font-mono">
                            Tip: Upload your entire NCERT History ZIP to query across timelines.
                        </div>
                    </div>

                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="font-bold text-lg mb-2 text-gray-900 dark:text-white flex items-center gap-2">
                            <span className="material-symbols-outlined text-purple-500">podcasts</span> Deep Dive Podcast
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                            Tired of reading? Use the &quot;Audio Overview&quot; feature to turn complex topics like &quot;Fiscal Policy&quot; into an engaging 2-person podcast conversation. Listen while commuting.
                        </p>
                        <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded text-xs text-purple-700 dark:text-purple-300 font-mono">
                            Tip: Great for revising &quot;The Hindu&quot; editorials weekly.
                        </div>
                    </div>

                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="font-bold text-lg mb-2 text-gray-900 dark:text-white flex items-center gap-2">
                            <span className="material-symbols-outlined text-green-500">search</span> Deep Research
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                            Ask complex questions like &quot;Compare the land revenue systems of Mughal and British India based on my notes.&quot; It analyzes *your* sources to give citations, not hallucinations.
                        </p>
                    </div>

                    <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="font-bold text-lg mb-2 text-gray-900 dark:text-white flex items-center gap-2">
                            <span className="material-symbols-outlined text-amber-500">account_tree</span> Mind Tree Method
                        </h4>
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                            Use it to generate &apos;suggested questions&apos;. Treat these as a mind map. If you can&apos;t answer a suggested question, that&apos;s a hole in your preparation. Fill it immediately.
                        </p>
                    </div>
                </div>
            </div>

            {/* Section 2: Productivity Arsenal */}
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-lg flex items-center justify-center">
                        <span className="material-symbols-outlined">build</span>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Productivity Toolkit</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <a href="https://momentumdash.com/" target="_blank" rel="noopener noreferrer" className="group block bg-surface-light dark:bg-surface-dark rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 hover:border-teal-500 transition-colors">
                        <div className="h-24 bg-gray-200 dark:bg-gray-700 bg-cover bg-center group-hover:scale-105 transition-transform duration-500" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80')" }}></div>
                        <div className="p-5">
                            <h4 className="font-bold text-lg text-gray-900 dark:text-white mb-1 flex items-center justify-between">
                                Momentum <span className="material-symbols-outlined text-teal-500 opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
                            </h4>
                            <p className="text-xs text-gray-500 mb-3">Browser Extension</p>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">Replaces your new tab page with a personal dashboard featuring to-do, weather, and daily inspiration to eliminate distractions.</p>
                        </div>
                    </a>

                    <a href="https://www.forestapp.cc/" target="_blank" rel="noopener noreferrer" className="group block bg-surface-light dark:bg-surface-dark rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 hover:border-green-500 transition-colors">
                        <div className="h-24 bg-green-100 dark:bg-green-900 bg-cover bg-center group-hover:scale-105 transition-transform duration-500" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=800&q=80')" }}></div>
                        <div className="p-5">
                            <h4 className="font-bold text-lg text-gray-900 dark:text-white mb-1 flex items-center justify-between">
                                Forest <span className="material-symbols-outlined text-green-500 opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
                            </h4>
                            <p className="text-xs text-gray-500 mb-3">Mobile App</p>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">Stay focused by planting real trees. If you leave the app to check Instagram, your tree dies. Gamified focus timer.</p>
                        </div>
                    </a>

                    <a href="https://www.notion.so/" target="_blank" rel="noopener noreferrer" className="group block bg-surface-light dark:bg-surface-dark rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 hover:border-gray-500 transition-colors">
                        <div className="h-24 bg-gray-100 dark:bg-gray-800 bg-cover bg-center group-hover:scale-105 transition-transform duration-500" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80')" }}></div>
                        <div className="p-5">
                            <h4 className="font-bold text-lg text-gray-900 dark:text-white mb-1 flex items-center justify-between">
                                Notion <span className="material-symbols-outlined text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
                            </h4>
                            <p className="text-xs text-gray-500 mb-3">Knowledge Base</p>
                            <p className="text-gray-600 dark:text-gray-400 text-sm">The all-in-one workspace. We recommend creating a personal wiki for your &quot;Error Logs&quot; (mistakes made in mock tests).</p>
                        </div>
                    </a>
                </div>
            </div>

            {/* Section 3: AI tools now live in the curated resources list */}
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-6 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">Free AI study tools</h3>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">A short, checked list of AI tools for studying, with the other free resources.</p>
                </div>
                <Link
                    href="/resources?category=ai-tools"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-4 font-semibold text-on-primary hover:brightness-110"
                >
                    See AI study tools
                </Link>
            </div>

            <div className="h-12 text-center text-sm text-gray-400 italic">
                More tools added weekly based on community feedback.
            </div>
        </div>
    );
}
