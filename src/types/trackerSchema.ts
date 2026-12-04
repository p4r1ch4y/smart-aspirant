import { z } from '@/utils/zod';
import { TaskStatus } from '@/types/tracker';

// Zod schemas for the saved/imported tracker state (AppState in src/types/tracker.ts).
// Used to reject corrupt local data and bad backup files before they reach the UI.
// Keep in step with src/types/tracker.ts.

const str = z.string();
const num = z.number().finite();

export const TaskSchema = z.object({
    id: str,
    title: str,
    description: str,
    durationMinutes: num,
    status: z.enum(TaskStatus),
    type: z.enum(['CORE', 'REVIEW', 'OPTIONAL', 'RECOVERY']),
    subject: str,
    topic: str,
    notes: str.optional(),
    confidence: num.optional(),
    dependencies: z.array(str).optional(),
});

export const DayPlanSchema = z.object({
    id: str,
    date: str,
    tasks: z.array(TaskSchema),
    energyLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    mood: str.optional(),
    reflection: str.optional(),
    aiReasoning: str.optional(),
});

export const CourseSchema = z.object({
    id: str,
    name: str,
    schedule: str.optional(),
    contextUrl: str.optional(),
    rawContext: str.optional(),
    description: str.optional(),
    keyTopics: z.array(str).optional(),
    relevanceToGoal: str.optional(),
    importanceScore: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
});

export const CustomHabitSchema = z.object({
    id: str,
    name: str,
    color: str,
    history: z.array(str),
});

export const UserProfileSchema = z.object({
    name: str,
    email: str.optional(),
    mainGoal: str,
    courses: z.array(CourseSchema),
    syllabus: str.optional(),
    availabilityHours: num,
    experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
    xp: num,
    streak: num,
    // Older saves have no habits list; the loader fills it in.
    customHabits: z.array(CustomHabitSchema).optional(),
    theme: z.enum(['DEFAULT', 'MIDNIGHT', 'OCEAN', 'FOREST', 'SUNSET']).optional(),
    themeMode: z.enum(['LIGHT', 'DARK']).optional(),
});

export const RoadmapItemSchema = z.object({
    id: str,
    week: num,
    subject: str,
    topic: str,
    description: str,
    status: z.enum(['LOCKED', 'ACTIVE', 'DONE']),
});

export const VideoItemSchema = z.object({
    id: str,
    title: str,
    duration: str,
    videoId: str,
    playlistId: str.optional(),
    completed: z.boolean(),
});

export const VideoCourseSchema = z.object({
    id: str,
    title: str,
    instructor: str,
    description: str,
    progress: num,
    totalLessons: num,
    thumbnail: str,
    videos: z.array(VideoItemSchema),
    daysLeft: num.optional(),
    isPlaylist: z.boolean().optional(),
});

export const VideoNoteSchema = z.object({ videoId: str, content: str });

export const ExamTargetSchema = z.object({ name: str, date: str });

export const AppStateSchema = z.object({
    view: z.enum(['LANDING', 'ONBOARDING', 'DASHBOARD', 'STUDY_MODE']),
    userProfile: UserProfileSchema.nullable(),
    roadmap: z.array(RoadmapItemSchema),
    currentDayPlan: DayPlanSchema.nullable(),
    history: z.array(DayPlanSchema),
    backlog: z.array(TaskSchema),
    activeTaskId: str.nullable(),
    // Older saves predate video courses; the loader fills them in.
    videoCourses: z.array(VideoCourseSchema).optional(),
    videoNotes: z.array(VideoNoteSchema).optional(),
    examTarget: ExamTargetSchema.optional(),
});

/** First problem found, as a short path and message, for showing in an import error. */
export const describeStateProblem = (input: unknown): string | null => {
    const result = AppStateSchema.safeParse(input);
    if (result.success) return null;
    const issue = result.error.issues[0];
    const path = issue.path.length > 0 ? issue.path.join('.') : 'file';
    return `${path}: ${issue.message}`;
};
