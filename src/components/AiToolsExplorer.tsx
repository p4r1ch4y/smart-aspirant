'use client';

import React, { useState } from 'react';
import { AI_TOOLS_DATA, ToolSection } from '@/data/aiTools';

export const AiToolsExplorer = () => {
    const [expandedSection, setExpandedSection] = useState<string | null>(AI_TOOLS_DATA[0].title);

    const toggleSection = (title: string) => {
        if (expandedSection === title) {
            setExpandedSection(null);
        } else {
            setExpandedSection(title);
        }
    };

    const getThemeColors = (theme: ToolSection['theme']) => {
        switch (theme) {
            case 'blue':
                return {
                    bg: 'bg-blue-50 dark:bg-blue-900/20',
                    border: 'border-blue-200 dark:border-blue-800',
                    text: 'text-blue-700 dark:text-blue-300',
                    iconBg: 'bg-blue-100 dark:bg-blue-900/40'
                };
            case 'emerald':
                return {
                    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
                    border: 'border-emerald-200 dark:border-emerald-800',
                    text: 'text-emerald-700 dark:text-emerald-300',
                    iconBg: 'bg-emerald-100 dark:bg-emerald-900/40'
                };
            case 'violet':
                return {
                    bg: 'bg-violet-50 dark:bg-violet-900/20',
                    border: 'border-violet-200 dark:border-violet-800',
                    text: 'text-violet-700 dark:text-violet-300',
                    iconBg: 'bg-violet-100 dark:bg-violet-900/40'
                };
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg flex items-center justify-center">
                    <span className="material-symbols-outlined">extension</span>
                </div>
                <div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">AI Tools Directory</h3>
                    <p className="text-sm text-gray-500">75+ Curated tools for every student need.</p>
                </div>
            </div>

            <div className="space-y-4">
                {AI_TOOLS_DATA.map((section) => {
                    const isOpen = expandedSection === section.title;
                    const colors = getThemeColors(section.theme);

                    return (
                        <div
                            key={section.title}
                            className={`rounded-2xl border transition-all duration-300 overflow-hidden ${isOpen ? 'bg-surface-light dark:bg-surface-dark border-gray-200 dark:border-gray-700 shadow-lg' : 'bg-transparent border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900'}`}
                        >
                            <button
                                onClick={() => toggleSection(section.title)}
                                className="w-full flex items-center justify-between p-6 text-left focus:outline-none"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.iconBg} ${colors.text}`}>
                                        <span className="material-symbols-outlined text-2xl">
                                            {section.theme === 'blue' ? 'terminal' : section.theme === 'emerald' ? 'school' : 'auto_fix_high'}
                                        </span>
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-gray-900 dark:text-white">{section.title}</h4>
                                        <p className="text-sm text-gray-500">{section.description}</p>
                                    </div>
                                </div>
                                <span className={`material-symbols-outlined transition-transform duration-300 text-gray-400 ${isOpen ? 'rotate-180' : ''}`}>
                                    expand_more
                                </span>
                            </button>

                            {isOpen && (
                                <div className="px-6 pb-8 animate-fade-in">
                                    <div className="space-y-8">
                                        {section.categories.map((cat, idx) => (
                                            <div key={idx}>
                                                <h5 className={`font-bold text-sm uppercase tracking-wider mb-4 ${colors.text} flex items-center gap-2`}>
                                                    <span className="w-8 h-[1px] bg-current opacity-50"></span>
                                                    {cat.title}
                                                </h5>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {cat.tools.map(tool => (
                                                        <a
                                                            key={tool.id}
                                                            href={tool.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="block p-4 rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-black/20 hover:border-gray-300 dark:hover:border-gray-600 transition-all hover:shadow-sm group"
                                                        >
                                                            <div className="flex justify-between items-start mb-1">
                                                                <h6 className="font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">{tool.name}</h6>
                                                                <span className="material-symbols-outlined text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">open_in_new</span>
                                                            </div>
                                                            <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{tool.description}</p>
                                                        </a>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
