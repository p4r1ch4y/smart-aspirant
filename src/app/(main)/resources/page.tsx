'use client';

import React, { useState, Suspense } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { useSearchParams } from 'next/navigation';
import SyllabusView from '@/components/resources/SyllabusView';
import VideoLearningView from '@/components/resources/VideoLearningView';
import { SUBJECTS_DATA, SubjectData, Topic } from '@/data/subjects';

type Tab = 'SUBJECTS' | 'CURRENT_AFFAIRS' | 'PAPERS' | 'VIDEOS' | 'SYLLABUS';

function ResourcesContent() {
    const { state } = useTracker();
    const searchParams = useSearchParams();
    const tabFromUrl = (params: typeof searchParams): Tab | null => {
        const tab = params.get('tab');
        return tab && ['SUBJECTS', 'CURRENT_AFFAIRS', 'PAPERS', 'VIDEOS', 'SYLLABUS'].includes(tab) ? (tab as Tab) : null;
    };
    const [activeTab, setActiveTab] = useState<Tab>(() => tabFromUrl(searchParams) ?? 'SUBJECTS');
    const [prevSearchParams, setPrevSearchParams] = useState(searchParams);
    if (searchParams !== prevSearchParams) {
        setPrevSearchParams(searchParams);
        const nextTab = tabFromUrl(searchParams);
        if (nextTab) setActiveTab(nextTab);
    }
    const [selectedSubjectId, setSelectedSubjectId] = useState<string>('Polity');
    const [customTopics, setCustomTopics] = useState<Record<string, Topic[]>>({}); // Key: SubjectID-ChapterID
    const [isAddingTopic, setIsAddingTopic] = useState<{ chapterId: number | null, text: string }>({ chapterId: null, text: '' });

    const xp = state.userProfile?.xp || 0;
    const level = Math.floor(xp / 1000) + 1;

    const currentSubject = SUBJECTS_DATA[selectedSubjectId];

    const handleAddTopic = (chapterId: number) => {
        if (!isAddingTopic.text.trim()) return;
        const key = `${selectedSubjectId}-${chapterId}`;
        const newTopic: Topic = { title: isAddingTopic.text, subtopics: 0, xp: 20 }; // Default custom topic XP
        setCustomTopics(prev => ({
            ...prev,
            [key]: [...(prev[key] || []), newTopic]
        }));
        setIsAddingTopic({ chapterId: null, text: '' });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Exam Resources</h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">Comprehensive study material tailored for UPSC aspirants.</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-full border border-yellow-500/20">
                    <span className="material-symbols-outlined text-sm">bolt</span>
                    <span className="text-xs font-bold uppercase">XP Boost Active</span>
                </div>
            </div>

            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav aria-label="Tabs" className="-mb-px flex space-x-8 overflow-x-auto">
                    {[
                        { id: 'SUBJECTS', label: 'Exam Subjects', icon: 'menu_book' },
                        { id: 'SYLLABUS', label: 'Syllabus & Pattern', icon: 'list_alt' },
                        { id: 'CURRENT_AFFAIRS', label: 'Current Affairs', icon: 'article' },
                        { id: 'PAPERS', label: 'Previous Papers', icon: 'description' },
                        { id: 'VIDEOS', label: 'Video Lectures', icon: 'video_library' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as Tab)}
                            className={`${activeTab === tab.id
                                ? 'border-primary text-primary'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors`}
                        >
                            <span className="material-symbols-outlined text-lg">{tab.icon}</span>
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            {activeTab === 'SUBJECTS' && (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {/* Sidebar */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 p-4 sticky top-4">
                            <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4">Select Subject</h3>
                            <div className="space-y-1">
                                {Object.values(SUBJECTS_DATA).map((subject) => (
                                    <button
                                        key={subject.id}
                                        onClick={() => setSelectedSubjectId(subject.id)}
                                        className={`w-full text-left px-3 py-2 rounded-lg font-medium text-sm flex items-center justify-between group transition-colors ${selectedSubjectId === subject.id
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-surface-dark-hover'
                                            }`}
                                    >
                                        <span>{subject.title}</span>
                                        {selectedSubjectId === subject.id && <span className="material-symbols-outlined text-base">chevron_right</span>}
                                    </button>
                                ))}
                            </div>
                            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg p-4 text-white">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="text-xs font-medium uppercase opacity-80">Total Progress</span>
                                        <span className="material-symbols-outlined text-white/50">military_tech</span>
                                    </div>
                                    <div className="text-2xl font-bold mb-1">{xp.toLocaleString()} XP</div>
                                    <p className="text-xs opacity-80 mb-3">Level {level} - Scholar</p>
                                    <div className="w-full bg-black/20 h-1.5 rounded-full overflow-hidden">
                                        <div className="bg-white h-full rounded-full" style={{ width: `${(xp % 1000) / 10}%` }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="lg:col-span-3 space-y-6">
                        <div className="bg-surface-light dark:bg-surface-dark rounded-xl p-6 border border-gray-200 dark:border-gray-800 flex justify-between items-center relative overflow-hidden">
                            <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-primary/5 to-transparent"></div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-2">
                                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{currentSubject.title}</h2>
                                    <span className={`px-2 py-0.5 rounded text-xs font-medium border ${currentSubject.priority === 'High'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800'
                                        : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800'
                                        }`}>
                                        {currentSubject.priority} Priority
                                    </span>
                                </div>
                                <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xl">{currentSubject.description}</p>
                            </div>
                            <div className="hidden md:block relative z-10 text-right">
                                <div className={`text-3xl font-bold ${currentSubject.color}`}>{currentSubject.completion}%</div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">Completion</div>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {currentSubject.chapters.map((chapter) => (
                                <div key={chapter.id} className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
                                    <button className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-surface-dark-hover/50 hover:bg-gray-100 dark:hover:bg-surface-dark-hover transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">{chapter.id}</div>
                                            <div className="text-left">
                                                <h3 className="text-base font-semibold text-gray-900 dark:text-white">{chapter.title}</h3>
                                                <p className="text-xs text-gray-500">{chapter.details}</p>
                                            </div>
                                        </div>
                                        <span className="material-symbols-outlined text-gray-400">expand_less</span>
                                    </button>
                                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {/* Standard Topics */}
                                        {chapter.topics.map((topic, index) => (
                                            <div key={index} className={`p-4 flex items-center gap-4 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group ${topic.progress ? 'bg-primary/5' : ''}`}>
                                                <label className="checkbox-wrapper relative flex items-center cursor-pointer">
                                                    <input defaultChecked={topic.completed} className="peer sr-only" type="checkbox" />
                                                    <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 rounded flex items-center justify-center transition-all peer-checked:bg-primary peer-checked:border-primary peer-hover:border-primary">
                                                        <span className="material-symbols-outlined text-white text-[14px] hidden peer-checked:block">check</span>
                                                    </div>
                                                </label>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-center">
                                                        <h4 className={`text-sm font-medium text-gray-900 dark:text-white ${topic.completed ? 'line-through decoration-gray-400 decoration-2 text-opacity-60' : ''}`}>
                                                            {topic.title}
                                                        </h4>
                                                        {topic.progress && <button className="text-xs text-primary hover:text-primary/80 font-medium">Continue Reading</button>}
                                                    </div>
                                                    {topic.progress && (
                                                        <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full mt-2 overflow-hidden">
                                                            <div className="bg-primary h-full rounded-full" style={{ width: `${topic.progress}%` }}></div>
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-2 mt-1">
                                                        {topic.completed && <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">Completed</span>}
                                                        {topic.progress && <span className="text-[10px] text-gray-500">Reading in progress...</span>}
                                                        <span className={`text-[10px] ${topic.reward ? 'font-bold text-orange-500' : 'text-gray-400'}`}>
                                                            {topic.reward ? `+${topic.reward} XP Reward` : `+${topic.xp} XP Available`}
                                                        </span>
                                                    </div>
                                                </div>
                                                {topic.completed && <div className="text-green-500"><span className="material-symbols-outlined">check_circle</span></div>}
                                            </div>
                                        ))}

                                        {/* Custom Topics */}
                                        {customTopics[`${currentSubject.id}-${chapter.id}`]?.map((topic, index) => (
                                            <div key={`custom-${index}`} className="p-4 flex items-center gap-4 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                                                <label className="checkbox-wrapper relative flex items-center cursor-pointer">
                                                    <input className="peer sr-only" type="checkbox" />
                                                    <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-600 rounded flex items-center justify-center transition-all peer-checked:bg-primary peer-checked:border-primary peer-hover:border-primary">
                                                        <span className="material-symbols-outlined text-white text-[14px] hidden peer-checked:block">check</span>
                                                    </div>
                                                </label>
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">{topic.title}</h4>
                                                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 text-[10px] font-medium">Custom</span>
                                                    </div>
                                                    <span className="text-[10px] text-gray-400 mt-1 block">+{topic.xp} XP Available</span>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Add Logic */}
                                        <div className="p-2">
                                            {isAddingTopic.chapterId === chapter.id ? (
                                                <div className="flex gap-2 p-2">
                                                    <input
                                                        type="text"
                                                        autoFocus
                                                        value={isAddingTopic.text}
                                                        onChange={(e) => setIsAddingTopic({ ...isAddingTopic, text: e.target.value })}
                                                        placeholder="Enter topic name..."
                                                        className="flex-1 text-sm bg-gray-50 dark:bg-background-dark border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
                                                        onKeyDown={(e) => e.key === 'Enter' && handleAddTopic(chapter.id)}
                                                    />
                                                    <button onClick={() => handleAddTopic(chapter.id)} className="bg-primary text-white p-2 rounded-lg hover:bg-primary-dark transition-colors">
                                                        <span className="material-symbols-outlined text-sm">add</span>
                                                    </button>
                                                    <button onClick={() => setIsAddingTopic({ chapterId: null, text: '' })} className="text-gray-400 hover:text-gray-600 p-2">
                                                        <span className="material-symbols-outlined text-sm">close</span>
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setIsAddingTopic({ chapterId: chapter.id, text: '' })}
                                                    className="w-full py-2 text-xs font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors flex items-center justify-center gap-1"
                                                >
                                                    <span className="material-symbols-outlined text-sm">add</span> Add Custom Topic
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-8 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl p-4 flex items-center gap-4">
                            <div className="bg-blue-500 rounded-full p-2 text-white">
                                <span className="material-symbols-outlined text-xl">star</span>
                            </div>
                            <div className="flex-1">
                                <h4 className="text-sm font-bold text-gray-900 dark:text-white">Keep it up!</h4>
                                <p className="text-xs text-gray-600 dark:text-gray-400">Finish 2 more subtopics to reach your daily goal.</p>
                            </div>
                            <button className="text-sm font-semibold text-primary hover:text-blue-700 dark:hover:text-blue-400">View Goals</button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'CURRENT_AFFAIRS' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <a href="https://www.thehindu.com/opinion/editorial/" target="_blank" rel="noopener noreferrer" className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg group">
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            <span className="material-symbols-outlined text-2xl text-gray-600 dark:text-gray-400 group-hover:text-primary">newspaper</span>
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">The Hindu Editorials</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Daily analysis of important national and international events.</p>
                        <span className="text-xs font-semibold text-primary flex items-center gap-1">Read Now <span className="material-symbols-outlined text-sm">arrow_forward</span></span>
                    </a>
                    <a href="https://indianexpress.com/section/explained/" target="_blank" rel="noopener noreferrer" className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg group">
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4 group-hover:bg-orange-500/10 group-hover:text-orange-500 transition-colors">
                            <span className="material-symbols-outlined text-2xl text-gray-600 dark:text-gray-400 group-hover:text-orange-500">lightbulb</span>
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Indian Express Explained</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">In-depth explanation of complex topics and current issues.</p>
                        <span className="text-xs font-semibold text-primary flex items-center gap-1">Read Now <span className="material-symbols-outlined text-sm">arrow_forward</span></span>
                    </a>
                    <a href="https://pib.gov.in/" target="_blank" rel="noopener noreferrer" className="bg-surface-light dark:bg-surface-dark p-6 rounded-xl border border-gray-200 dark:border-gray-800 hover:border-primary/50 transition-all hover:shadow-lg group">
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-4 group-hover:bg-green-500/10 group-hover:text-green-500 transition-colors">
                            <span className="material-symbols-outlined text-2xl text-gray-600 dark:text-gray-400 group-hover:text-green-500">campaign</span>
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">PIB Updates</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Official government press releases and policy updates.</p>
                        <span className="text-xs font-semibold text-primary flex items-center gap-1">Read Now <span className="material-symbols-outlined text-sm">arrow_forward</span></span>
                    </a>
                </div>
            )}

            {activeTab === 'PAPERS' && (
                <div className="bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 p-6">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Previous Year Questions (PYQs)</h3>
                    <div className="space-y-4">
                        {[2024, 2023, 2022, 2021].map(year => (
                            <div key={year} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-surface-dark-hover rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group">
                                <div className="flex items-center gap-4">
                                    <div className="bg-white dark:bg-surface-dark p-2 rounded shadow-sm font-bold text-gray-900 dark:text-white">{year}</div>
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-white">UPSC CSE Prelims - General Studies I</h4>
                                        <p className="text-xs text-gray-500">Official Question Paper</p>
                                    </div>
                                </div>
                                <button className="p-2 text-gray-400 group-hover:text-primary transition-colors">
                                    <span className="material-symbols-outlined">download</span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'VIDEOS' && (
                <VideoLearningView />
            )}

            {activeTab === 'SYLLABUS' && (
                <SyllabusView />
            )}

            {/* External Resources Section (Always visible) */}
            <div className="lg:col-span-4 mt-8 pt-8 border-t border-gray-200 dark:border-gray-800">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Trusted External Resources</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <a href="https://freeupsc.org/" target="_blank" rel="noopener noreferrer" className="group p-4 bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 rounded-xl hover:border-primary/50 hover:shadow-md transition-all flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-lg">
                            <span className="material-symbols-outlined">school</span>
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary transition-colors">Free UPSC</h4>
                            <p className="text-xs text-gray-500">Free Study Materials</p>
                        </div>
                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary">open_in_new</span>
                    </a>

                    <a href="https://ndl.education.gov.in/home" target="_blank" rel="noopener noreferrer" className="group p-4 bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 rounded-xl hover:border-primary/50 hover:shadow-md transition-all flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                            <span className="material-symbols-outlined">library_books</span>
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary transition-colors">NDL Education</h4>
                            <p className="text-xs text-gray-500">Academic Repository</p>
                        </div>
                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary">open_in_new</span>
                    </a>

                    <a href="https://ndl.iitkgp.ac.in/" target="_blank" rel="noopener noreferrer" className="group p-4 bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 rounded-xl hover:border-primary/50 hover:shadow-md transition-all flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <span className="material-symbols-outlined">menu_book</span>
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary transition-colors">NDL IIT KGP</h4>
                            <p className="text-xs text-gray-500">Research & Thesis</p>
                        </div>
                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary">open_in_new</span>
                    </a>

                    <a href="https://issf.org.in/" target="_blank" rel="noopener noreferrer" className="group p-4 bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 rounded-xl hover:border-primary/50 hover:shadow-md transition-all flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                            <span className="material-symbols-outlined">public</span>
                        </div>
                        <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary transition-colors">ISSF</h4>
                            <p className="text-xs text-gray-500">Strategic Studies</p>
                        </div>
                        <span className="material-symbols-outlined text-gray-400 group-hover:text-primary">open_in_new</span>
                    </a>
                </div>
            </div>
        </div>
    );
}

export default function ResourcesPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading resources...</div>}>
            <ResourcesContent />
        </Suspense>
    );
}
