'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AppState, UserProfile, TaskStatus, DayPlan, RoadmapItem, Task, VideoCourse } from '@/types/tracker';
import { useSetting } from '@/db';
import { loadState, saveState, clearSavedState, validateState } from '@/utils/storage';
import { clearGeminiKey } from '@/services/ai/keyStore';
import { toLocalDateKey } from '@/utils/date';
import { stripSeededMockHistory } from '@/utils/legacyCleanup';
import { v4 as uuidv4 } from 'uuid';

// --- Logic from TrackerPage (Helper functions) ---

const calculateStreak = (history: DayPlan[], currentDay: DayPlan | null): number => {
    const allDays = [...history];
    if (currentDay && (currentDay.tasks ?? []).some(t => t.status === TaskStatus.COMPLETED)) {
        allDays.push(currentDay);
    }

    allDays.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let streak = 0;
    let lastDate: Date | null = null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const day of allDays) {
        const hasCompletion = (day.tasks ?? []).some(t => t.status === TaskStatus.COMPLETED);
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
    completeOnboarding: (profile: UserProfile, roadmap: RoadmapItem[], dayOneTasks?: Task[]) => void;
    isInitialized: boolean;
    mobileMenuOpen: boolean;
    toggleMobileMenu: () => void;
    closeMobileMenu: () => void;
    addVideoCourse: (course: VideoCourse) => void;
    deleteVideoCourse: (id: string) => void;
    updateVideoProgress: (courseId: string, videoId: string) => void;
    saveVideoNote: (videoId: string, content: string) => void;
    /** True only while a cloud session is active. */
    isSignedIn: boolean;
    /** Signs out; optionally wipes this device's copy of the data and the AI key. */
    signOut: (clearDevice: boolean) => Promise<void>;
}

const TrackerContext = createContext<TrackerContextType | undefined>(undefined);

export function TrackerProvider({ children }: { children: ReactNode }) {
    const [rawState, setState] = useState<AppState>(INITIAL_STATE);
    // Name sync: setting 'profile.name' is the source of truth. It is overlaid on an
    // existing planner profile (never creates one). Derived, not an effect, so no loop;
    // the overlaid name is what gets saved and synced.
    const profileName = useSetting<string>('profile.name', '')?.trim() ?? '';
    const state = useMemo<AppState>(
        () => (profileName && rawState.userProfile && rawState.userProfile.name !== profileName
            ? { ...rawState, userProfile: { ...rawState.userProfile, name: profileName } }
            : rawState),
        [rawState, profileName],
    );
    const [isInitialized, setIsInitialized] = useState(false);
    const [guestThemeMode, setGuestThemeMode] = useState<'LIGHT' | 'DARK'>('DARK');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const toggleMobileMenu = () => setMobileMenuOpen(prev => !prev);
    const closeMobileMenu = () => setMobileMenuOpen(false);

    const [isSignedIn, setIsSignedIn] = useState(false);
    // Cloud sync starts only after the cloud copy was pulled for this user, so a
    // fresh device can never upload its empty state over existing cloud data.
    const [syncReady, setSyncReady] = useState(false);
    const pulledForUser = useRef<string | null>(null);

    const withStreak = (s: AppState): AppState =>
        s.userProfile ? { ...s, userProfile: { ...s.userProfile, streak: calculateStreak(s.history, s.currentDayPlan) } } : s;

    // Load local data (no demo data is ever generated). Runs after mount because
    // localStorage does not exist on the server. The state update is deferred out of
    // the effect body, so it does not cascade into a synchronous re-render.
    useEffect(() => {
        let cancelled = false;
        queueMicrotask(() => {
            if (cancelled) return;
            const localData = loadState();
            let newState: AppState = INITIAL_STATE;
            if (localData) {
                newState = {
                    ...INITIAL_STATE,
                    ...localData,
                    history: stripSeededMockHistory(localData.history || []),
                    view: localData.userProfile ? 'DASHBOARD' : 'LANDING',
                };
                if (newState.userProfile && !newState.userProfile.customHabits) {
                    newState.userProfile = { ...newState.userProfile, customHabits: [] };
                }
            }
            setState(withStreak(newState));
            setIsInitialized(true);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const pullCloudData = useCallback(async (session: Session) => {
        if (pulledForUser.current === session.user.id) return;
        try {
            const { fetchUserData } = await import('@/services/supabase');
            const { data: cloudData, error } = await fetchUserData();
            const noRowYet = (error as { code?: string } | null)?.code === 'PGRST116';
            if (cloudData && !error && !validateState(cloudData)) {
                // Unreadable cloud copy: keep local data and do not start syncing over it.
                console.error('Cloud data failed validation; ignoring it');
                return;
            }
            if (cloudData && !error) {
                setState(prev => {
                    const loaded: AppState = {
                        ...INITIAL_STATE,
                        ...cloudData,
                        history: stripSeededMockHistory(cloudData.history || []),
                        view: prev.view === 'LANDING' ? 'DASHBOARD' : cloudData.view,
                    };
                    if (loaded.userProfile) {
                        loaded.userProfile = {
                            ...loaded.userProfile,
                            email: session.user.email,
                            customHabits: loaded.userProfile.customHabits || [],
                        };
                    }
                    return withStreak(loaded);
                });
            }
            if (!error || noRowYet) {
                pulledForUser.current = session.user.id;
                setSyncReady(true);
            }
        } catch (e) {
            console.error('Cloud fetch failed', e);
        }
    }, []);

    // Track the cloud session (initial session, sign-in, sign-out).
    useEffect(() => {
        if (!isInitialized) return;
        let cancelled = false;
        let unsubscribe: (() => void) | undefined;
        void import('@/services/supabase').then(({ getClient }) => {
            if (cancelled) return;
            const supabase = getClient();
            if (!supabase) return;
            const { data } = supabase.auth.onAuthStateChange((_event, session) => {
                setIsSignedIn(Boolean(session));
                if (session) {
                    void pullCloudData(session);
                } else {
                    pulledForUser.current = null;
                    setSyncReady(false);
                }
            });
            unsubscribe = () => data.subscription.unsubscribe();
        }).catch(() => console.error('Cloud module failed to load'));
        return () => {
            cancelled = true;
            unsubscribe?.();
        };
    }, [isInitialized, pullCloudData]);

    // Save locally on every change; sync to the cloud (debounced) only when signed in.
    useEffect(() => {
        if (!isInitialized || typeof window === 'undefined') return;
        saveState(state);
        if (!isSignedIn || !syncReady) return;
        const timer = setTimeout(() => {
            import('@/services/supabase')
                .then(({ syncUserData }) => syncUserData(state))
                .catch(() => console.error('Sync failed'));
        }, 2000);
        return () => clearTimeout(timer);
    }, [state, isInitialized, isSignedIn, syncReady]);

    const signOut = async (clearDevice: boolean) => {
        try {
            const { getClient } = await import('@/services/supabase');
            const supabase = getClient();
            if (supabase) await supabase.auth.signOut();
        } catch {
            console.error('Cloud sign-out failed');
        }
        setIsSignedIn(false);
        setSyncReady(false);
        pulledForUser.current = null;
        if (clearDevice) {
            clearSavedState();
            clearGeminiKey();
            setState(INITIAL_STATE);
        }
    };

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

    const completeOnboarding = (profile: UserProfile, roadmap: RoadmapItem[], dayOneTasks?: Task[]) => {
        const day1Tasks: Task[] = dayOneTasks && dayOneTasks.length > 0 ? dayOneTasks : [
            {
                id: uuidv4(),
                title: `Intro to ${roadmap[0]?.topic ?? 'your goal'}`,
                description: roadmap[0]?.description ?? 'Get started with your first study session.',
                durationMinutes: 45,
                type: 'CORE',
                status: TaskStatus.PENDING,
                subject: roadmap[0]?.subject ?? 'General',
                topic: roadmap[0]?.topic ?? 'General'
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
                id: toLocalDateKey(),
                date: new Date().toISOString(),
                tasks: day1Tasks,
                energyLevel: 'MEDIUM',
                aiReasoning: 'Welcome! We created a gentle start for your first day.'
            },
            view: 'DASHBOARD'
        });
    };

    const addVideoCourse = (course: VideoCourse) => {
        updateState({ videoCourses: [course, ...state.videoCourses] });
    };

    const deleteVideoCourse = (id: string) => {
        updateState({ videoCourses: state.videoCourses.filter(c => c.id !== id) });
    };

    const updateVideoProgress = (courseId: string, videoId: string) => {
        const newCourses = state.videoCourses.map(c => {
            if (c.id !== courseId) return c;
            const updatedVideos = c.videos.map((v) =>
                v.id === videoId ? { ...v, completed: !v.completed } : v
            );
            const completedCount = updatedVideos.filter((v) => v.completed).length;
            const progress = updatedVideos.length > 0 ? Math.round((completedCount / updatedVideos.length) * 100) : 0;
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
            saveVideoNote,
            isSignedIn,
            signOut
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
