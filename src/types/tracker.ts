
export enum TaskStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  SKIPPED = 'SKIPPED',
  PARTIAL = 'PARTIAL'
}

export enum ConfidenceLevel {
  LOW = 1,
  MEDIUM = 2,
  HIGH = 3,
  MASTERY = 5
}

export interface Task {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  status: TaskStatus;
  type: 'CORE' | 'REVIEW' | 'OPTIONAL' | 'RECOVERY';
  subject: string; // e.g., "Computer Science" or "Torts"
  topic: string; // e.g., "Linked Lists" or "Negligence"
  notes?: string;
  confidence?: ConfidenceLevel;
  dependencies?: string[]; // IDs of tasks that must be completed first
}

export interface DayPlan {
  id: string; // usually YYYY-MM-DD
  date: string;
  tasks: Task[];
  energyLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  mood?: string;
  reflection?: string; // End of day notes
  aiReasoning?: string; // Why the AI built this schedule
}

export interface Course {
  id: string;
  name: string; // e.g. "Cohort 3.0", "Linear Algebra"
  schedule?: string; // e.g. "Mon, Wed"
  contextUrl?: string; // Optional URL for reference
  rawContext?: string; // Pasted syllabus/brochure text
  description?: string; // AI generated summary
  keyTopics?: string[]; // AI extracted topics
  relevanceToGoal?: string; // AI explanation of why this matters for the user's Main Goal
  importanceScore?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface CustomHabit {
  id: string;
  name: string;
  color: string; // e.g. 'emerald', 'rose', 'indigo', 'amber', 'sky', 'fuchsia'
  history: string[]; // ISO date strings of completions
}

export type AppTheme = 'DEFAULT' | 'MIDNIGHT' | 'OCEAN' | 'FOREST' | 'SUNSET';

export interface UserProfile {
  name: string;
  email?: string; // Added for Auth
  mainGoal: string; // e.g., "Pass Bar Exam", "Learn React"
  courses: Course[]; // Active classes tracking
  syllabus?: string; // Optional user provided syllabus text
  availabilityHours: number;
  experienceLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  xp: number;
  streak: number;
  customHabits: CustomHabit[];
  theme?: AppTheme;
  themeMode?: 'LIGHT' | 'DARK';
}

export interface RoadmapItem {
  id: string;
  week: number;
  subject: string;
  topic: string;
  description: string;
  status: 'LOCKED' | 'ACTIVE' | 'DONE';
}

/** The exam the countdown tracks. Replaced by multi-exam targets in Phase 2. */
export interface ExamTarget {
  name: string;
  /** Exam day as a local `YYYY-MM-DD` key. */
  date: string;
}

export interface AppState {
  view: 'LANDING' | 'ONBOARDING' | 'DASHBOARD' | 'STUDY_MODE';
  userProfile: UserProfile | null;
  roadmap: RoadmapItem[];
  currentDayPlan: DayPlan | null;
  history: DayPlan[]; // Past days for the graph
  backlog: Task[]; // Missed tasks go here
  activeTaskId: string | null;
  videoCourses: VideoCourse[];
  videoNotes: VideoNote[];
  examTarget?: ExamTarget;
}

export interface StudyResource {
  title: string;
  type: 'VIDEO' | 'ARTICLE' | 'DOCS';
  url?: string;
  summary: string;
}

export interface VideoItem {
  id: string;
  title: string;
  duration: string;
  videoId: string; // YouTube Video ID
  playlistId?: string;
  completed: boolean;
}

export interface VideoCourse {
  id: string;
  title: string;
  instructor: string;
  description: string;
  progress: number;
  totalLessons: number;
  thumbnail: string;
  videos: VideoItem[];
  daysLeft?: number;
  isPlaylist?: boolean;
}

export interface VideoNote {
  videoId: string;
  content: string;
}
