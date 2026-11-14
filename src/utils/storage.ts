
import { AppState } from "@/types/tracker";

const KEY = 'gemini_adaptive_planner_v1';

export const saveState = (state: AppState) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save state", e);
  }
};

export const loadState = (): AppState | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

export const validateState = (input: unknown): input is AppState => {
  if (!input || typeof input !== 'object') return false;
  const data = input as Record<string, unknown>;

  // Basic structural checks
  const hasProfile = 'userProfile' in data;
  const hasRoadmap = 'roadmap' in data && Array.isArray(data.roadmap);
  const hasHistory = 'history' in data && Array.isArray(data.history);
  const hasBacklog = 'backlog' in data && Array.isArray(data.backlog);

  return hasProfile && hasRoadmap && hasHistory && hasBacklog;
};

/** Removes this device's saved copy of the app state. */
export const clearSavedState = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage blocked; nothing to clear
  }
};
