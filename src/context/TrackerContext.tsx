'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, UserProfile, TaskStatus, DayPlan, Task } from '@/types/tracker';
import { loadState, saveState } from '@/utils/storage';
import { syncUserData, fetchUserData, getClient } from '@/services/supabase';
import { v4 as uuidv4 } from 'uuid';

// --- Logic from TrackerPage (Helper functions) ---

const generateMockHistory = (): DayPlan[] => {
    const history: DayPlan[] = [];
    const today = new Date();

    for (let i = 28; i > 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);

        // Randomize status
        const r = Math.random();
        let tasks: Task[] = [];

        if (r > 0.3) {
            const isGoodDay = Math.random() > 0.4;
            tasks = [
                { id: '1', title: 'Components', status: isGoodDay ? TaskStatus.COMPLETED : TaskStatus.SKIPPED, type: 'CORE', durationMinutes: 30, description: '', subject: 'Frontend', topic: 'React' },
                { id: '2', title: 'Data Types', status: isGoodDay ? TaskStatus.COMPLETED : TaskStatus.COMPLETED, type: 'REVIEW', durationMinutes: 30, description: '', subject: 'CS Basics', topic: 'Variables' }
            ];
        }

        history.push({
            id: date.toISOString().split('T')[0],
            date: date.toISOString(),
            tasks: tasks,
            energyLevel: 'MEDIUM'
        });
    }
    return history;
};

const calculateStreak = (history: DayPlan[], currentDay: DayPlan | null): number => {
    const allDays = [...history];
    if (currentDay && currentDay.tasks.some(t => t.status === TaskStatus.COMPLETED)) {
        allDays.push(currentDay);
    }

    allDays.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let streak = 0;
    let lastDate: Date | null = null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const day of allDays) {
        const hasCompletion = day.tasks.some(t => t.status === TaskStatus.COMPLETED);
        if (!hasCompletion) continue;

        const dayDate = new Date(day.date);
        dayDate.setHours(0, 0, 0, 0);

        if (lastDate === null) {
            const diff = (today.getTime() - dayDate.getTime()) / (1000 * 3600 * 24);
            if (diff <= 1) {
                streak++;
                lastDate = dayDate;
            }
        } else {
            const diff = (lastDate.getTime() - dayDate.getTime()) / (1000 * 3600 * 24);
            if (diff === 1) {
                streak++;
                lastDate = dayDate;
            } else if (diff > 1) {
                break; // Gap found
            }
        }
    }
    return streak;
};

const INITIAL_STATE: AppState = {
    view: 'LANDING',
    userProfile: null,
    roadmap: [],
    currentDayPlan: null,
    history: [],
    backlog: [],
    activeTaskId: null,
    videoCourses: [],
    videoNotes: []
};

// --- Context Definition ---

interface TrackerContextType {
    state: AppState;
    updateState: (updates: Partial<AppState>) => void;
    startTask: (taskId: string) => void;
    finishTask: (notes: string, confidence: number) => void;
    guestThemeMode: 'LIGHT' | 'DARK';
    setGuestThemeMode: (mode: 'LIGHT' | 'DARK') => void;
    completeOnboarding: (profile: UserProfile, roadmap: any[]) => void;
    isInitialized: boolean;
    mobileMenuOpen: boolean;
    toggleMobileMenu: () => void;
    closeMobileMenu: () => void;
    addVideoCourse: (course: any) => void;
    deleteVideoCourse: (id: string) => void;
    updateVideoProgress: (courseId: string, videoId: string) => void;
    saveVideoNote: (videoId: string, content: string) => void;
}

const TrackerContext = createContext<TrackerContextType | undefined>(undefined);

export function TrackerProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<AppState>(INITIAL_STATE);
    const [isInitialized, setIsInitialized] = useState(false);
    const [guestThemeMode, setGuestThemeMode] = useState<'LIGHT' | 'DARK'>('DARK');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const toggleMobileMenu = () => setMobileMenuOpen(prev => !prev);
    const closeMobileMenu = () => setMobileMenuOpen(false);

    // Load Persistence
    useEffect(() => {
        const initApp = async () => {
            const localData = loadState();
            let newState = INITIAL_STATE;

            if (localData && localData.userProfile) {
                if (!localData.userProfile.customHabits) {
                    localData.userProfile.customHabits = [];
                }
                newState = { ...localData, history: localData.history || [], view: 'DASHBOARD' };
            } else {
                newState = { ...INITIAL_STATE, history: generateMockHistory() };
            }

            // Supabase Sync
            if (typeof window !== 'undefined') {
                const supabase = getClient();
                if (supabase) {
                    try {
                        const { data: { session } } = await supabase.auth.getSession();
                        if (session) {
                            const { data: cloudData, error } = await fetchUserData();
                            if (cloudData && !error) {
                                console.log("Loaded data from cloud");
                                newState = { ...cloudData, view: newState.view === 'LANDING' ? 'DASHBOARD' : cloudData.view };
                                if (newState.userProfile) newState.userProfile.email = session.user.email;
                                if (newState.userProfile && !newState.userProfile.customHabits) {
                                    newState.userProfile.customHabits = [];
                                }
                            }
                        }
                    } catch (e) {
                        console.error("Cloud fetch failed", e);
                    }
                }
            }

            if (newState.userProfile) {
                const streak = calculateStreak(newState.history, newState.currentDayPlan);
                newState.userProfile.streak = streak;
            }

            setState(newState);
            setIsInitialized(true);
        };

        if (typeof window !== 'undefined') {
            initApp();
        }
    }, []);

    // Save Persistence
    useEffect(() => {
        if (isInitialized && typeof window !== 'undefined') {
            saveState(state);
            const supabase = getClient();
            if (supabase && state.userProfile?.email) {
                syncUserData(state).catch(err => console.error("Sync failed", err));
            }
        }
    }, [state, isInitialized]);

    const updateState = (updates: Partial<AppState>) => {
        setState(prev => {
            const newState = { ...prev, ...updates };
            if (newState.userProfile) {
                const streak = calculateStreak(newState.history, newState.currentDayPlan);
                if (streak !== newState.userProfile.streak) {
                    newState.userProfile = { ...newState.userProfile, streak };
                }
            }
            return newState;
        });
    };

    const startTask = (taskId: string) => {
        updateState({ activeTaskId: taskId, view: 'STUDY_MODE' });
    };

    const finishTask = (notes: string, confidence: number) => {
        if (!state.currentDayPlan || !state.activeTaskId) return;

        const newTasks = state.currentDayPlan.tasks.map(t => {
            if (t.id === state.activeTaskId) {
                return { ...t, status: TaskStatus.COMPLETED, notes, confidence };
            }
            return t;
        });

        const xpEarned = 50 + (confidence * 5);
        const newXP = (state.userProfile?.xp || 0) + xpEarned;

        updateState({
            currentDayPlan: { ...state.currentDayPlan, tasks: newTasks },
            userProfile: state.userProfile ? { ...state.userProfile, xp: newXP } : null,
            activeTaskId: null,
            view: 'DASHBOARD'
        });
    };

    const completeOnboarding = (profile: UserProfile, roadmap: any[]) => {
        const day1Tasks = [
            {
                id: uuidv4(),
                title: `Intro to ${roadmap[0].topic}`,
                description: roadmap[0].description,
                durationMinutes: 45,
                type: 'CORE',
                status: TaskStatus.PENDING,
                subject: roadmap[0].subject,
                topic: roadmap[0].topic
            } as const,
            {
                id: uuidv4(),
                title: "Setup & Orientation",
                description: "Prepare environment and tools.",
                durationMinutes: 30,
                type: 'OPTIONAL',
                status: TaskStatus.PENDING,
                subject: "General",
                topic: 'Setup'
            } as const
        ];

        updateState({
            userProfile: { ...profile, xp: 0, streak: 0, customHabits: [], themeMode: guestThemeMode },
            roadmap: roadmap,
            currentDayPlan: {
                id: new Date().toISOString().split('T')[0],
                date: new Date().toISOString(),
                tasks: day1Tasks as any,
                energyLevel: 'MEDIUM',
                aiReasoning: 'Welcome! We created a gentle start for your first day.'
            },
            view: 'DASHBOARD'
        });
    };

    const addVideoCourse = (course: any) => {
        updateState({ videoCourses: [course, ...state.videoCourses] });
    };

    const deleteVideoCourse = (id: string) => {
        updateState({ videoCourses: state.videoCourses.filter(c => c.id !== id) });
    };

    const updateVideoProgress = (courseId: string, videoId: string) => {
        const newCourses = state.videoCourses.map(c => {
            if (c.id !== courseId) return c;
            const updatedVideos = c.videos.map((v: any) =>
                v.id === videoId ? { ...v, completed: !v.completed } : v
            );
            const completedCount = updatedVideos.filter((v: any) => v.completed).length;
            const progress = Math.round((completedCount / updatedVideos.length) * 100);
            return { ...c, videos: updatedVideos, progress };
        });
        updateState({ videoCourses: newCourses });
    };

    const saveVideoNote = (videoId: string, content: string) => {
        const existing = state.videoNotes.find(n => n.videoId === videoId);
        let newNotes;
        if (existing) {
            newNotes = state.videoNotes.map(n => n.videoId === videoId ? { ...n, content } : n);
        } else {
            newNotes = [...state.videoNotes, { videoId, content }];
        }
        updateState({ videoNotes: newNotes });
    };

    return (
        <TrackerContext.Provider value={{
            state,
            updateState,
            startTask,
            finishTask,
            guestThemeMode,
            setGuestThemeMode,
            completeOnboarding,
            isInitialized,
            mobileMenuOpen,
            toggleMobileMenu,
            closeMobileMenu,
            addVideoCourse,
            deleteVideoCourse,
            updateVideoProgress,
            saveVideoNote
        }}>
            {children}
        </TrackerContext.Provider>
    );
}

export function useTracker() {
    const context = useContext(TrackerContext);
    if (context === undefined) {
        throw new Error('useTracker must be used within a TrackerProvider');
    }
    return context;
}
