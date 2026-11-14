import React from 'react';
import { EXAM_PATTERN, SYLLABUS_PRELIMS, SYLLABUS_MAINS, SyllabusSection } from '@/data/syllabus';

function SyllabusSectionCard({ section, className = "" }: { section: SyllabusSection, className?: string }) {
    return (
        <div className={`bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 p-6 ${className}`}>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{section.title}</h3>
            {section.description && <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 italic">{section.description}</p>}

            {section.items && (
                <ul className="space-y-2 list-disc list-inside text-gray-700 dark:text-gray-300 text-sm">
                    {section.items.map((item, idx) => (
                        <li key={idx} className="leading-relaxed pl-1 marker:text-primary">{item}</li>
                    ))}
                </ul>
            )}

            {section.table && (
                <div className="overflow-x-auto mt-4">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 uppercase text-xs font-bold">
                            <tr>
                                {section.table.headers.map((h, i) => (
                                    <th key={i} className="px-4 py-3 rounded-t-lg first:rounded-tl-lg last:rounded-tr-lg">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {section.table.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                    {row.map((cell, cIdx) => (
                                        <td key={cIdx} className="px-4 py-3 font-medium text-gray-900 dark:text-gray-200">{cell}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {section.table.caption && <p className="text-xs text-gray-500 mt-2">{section.table.caption}</p>}
                </div>
            )}

            {section.subSections && (
                <div className="space-y-6 mt-6">
                    {section.subSections.map((sub, idx) => (
                        <div key={idx} className="bg-gray-50 dark:bg-black/20 rounded-lg p-4">
                            <h4 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                                {sub.title}
                            </h4>
                            {sub.description && <p className="text-sm text-gray-500 mb-3">{sub.description}</p>}
                            {sub.items && (
                                <ul className="space-y-1 list-none text-sm text-gray-700 dark:text-gray-300">
                                    {sub.items.map((item, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <span className="material-symbols-outlined text-xs mt-1 text-gray-400">arrow_right</span>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {sub.table && (
                                <div className="overflow-x-auto mt-2 bg-white dark:bg-surface-dark rounded-lg border border-gray-200 dark:border-gray-700">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs font-bold">
                                            <tr>
                                                {sub.table.headers.map((h, i) => <th key={i} className="px-3 py-2">{h}</th>)}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {sub.table.rows.map((row, rIdx) => (
                                                <tr key={rIdx}>
                                                    {row.map((cell, cIdx) => <td key={cIdx} className="px-3 py-2 text-gray-800 dark:text-gray-200">{cell}</td>)}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {sub.table.caption && <p className="text-xs text-gray-500 p-2 italic bg-gray-50 dark:bg-black/10">{sub.table.caption}</p>}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function SyllabusView() {
    return (
        <div className="space-y-8 animate-fade-in-up">
            <div className="text-center md:text-left mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Exam Structure & Syllabus</h2>
                <p className="text-gray-500 dark:text-gray-400">Detailed breakdown of UPSC CSE 2026 pattern and topics.</p>
            </div>

            {/* Exam Pattern */}
            <section className="space-y-4">
                <div className="flex items-center gap-3 mb-2">
                    <span className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg material-symbols-outlined">
                        schema
                    </span>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wide">Exam Pattern</h2>
                </div>
                {EXAM_PATTERN.map((section, idx) => (
                    <SyllabusSectionCard key={idx} section={section} />
                ))}
            </section>

            {/* Prelims */}
            <section className="space-y-4 pt-6 border-t border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-3 mb-2">
                    <span className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg material-symbols-outlined">
                        fact_check
                    </span>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wide">Prelims Syllabus</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {SYLLABUS_PRELIMS.map((section, idx) => (
                        <SyllabusSectionCard key={idx} section={section} className="h-full" />
                    ))}
                </div>
            </section>

            {/* Mains */}
            <section className="space-y-4 pt-6 border-t border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-3 mb-2">
                    <span className="p-2 bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-lg material-symbols-outlined">
                        edit_document
                    </span>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wide">Mains Syllabus</h2>
                </div>
                <div className="grid grid-cols-1 gap-6">
                    {SYLLABUS_MAINS.map((section, idx) => (
                        <SyllabusSectionCard key={idx} section={section} />
                    ))}
                </div>
            </section>
        </div>
    );
}
