import type { GoogleGenAI, Schema, Type } from "@google/genai";
import { z } from "zod";
import { Task, UserProfile, StudyResource, Course } from "@/types/tracker";

import { AiKeyMissingError, getGeminiKey } from "@/services/ai/keyStore";

/** Every AI call is cut off after this long so a spinner can never hang forever. */
export const AI_TIMEOUT_MS = 45_000;

/** A failed AI call with a message that is safe to show to the user. */
export class AiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiRequestError";
  }
}

const statusOf = (error: unknown): number | undefined => {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" ? status : undefined;
};

/** Friendly message by HTTP status. Never includes SDK text, which may echo request details. */
export const friendlyAiMessage = (error: unknown): string => {
  if (error instanceof AiKeyMissingError) return error.message;
  if (error instanceof AiRequestError) return error.message;
  const name = (error as { name?: string } | null)?.name;
  if (name === "TimeoutError" || name === "AbortError") {
    return "The AI took too long to respond. Please try again.";
  }
  const status = statusOf(error);
  if (status === 400 || status === 401 || status === 403) {
    return "Google rejected the request. Check that your Gemini key is valid and allowed to use this model.";
  }
  if (status === 404) return "The AI model is not available for your key.";
  if (status === 429) return "You hit the Gemini rate or quota limit. Wait a bit and try again.";
  if (status !== undefined && status >= 500) return "The Gemini service had a problem. Please try again shortly.";
  return "The AI request failed. Check your connection and try again.";
};

/** Same as friendlyAiMessage; use in UI catch blocks. */
export const aiErrorMessage = friendlyAiMessage;

/** Logs name and status only, never the error object, message or request config. */
const logAiFailure = (label: string, error: unknown) => {
  const name = (error as { name?: string } | null)?.name ?? "Error";
  console.error(`${label} failed (${name}${statusOf(error) !== undefined ? `, status ${statusOf(error)}` : ""})`);
};

/** Runs an AI call. AiKeyMissingError passes through untouched; everything else becomes AiRequestError. */
const guarded = async <T>(label: string, run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    if (error instanceof AiKeyMissingError) throw error;
    logAiFailure(label, error);
    throw new AiRequestError(friendlyAiMessage(error));
  }
};

/** Timeout settings applied to every generateContent call. */
const callOptions = () => ({
  abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
  httpOptions: { timeout: AI_TIMEOUT_MS },
});

// The SDK is loaded on first use so it stays out of the main bundle. The client is
// built per call from the user's own key, which stays in this browser (see keyStore.ts).
const getAi = async (): Promise<GoogleGenAI> => {
  const apiKey = getGeminiKey();
  if (!apiKey) throw new AiKeyMissingError();
  const { GoogleGenAI: Client } = await import("@google/genai");
  return new Client({ apiKey });
};

/** Checks a key with a cheap metadata call before the user saves it. */
export const testGeminiKey = async (apiKey: string): Promise<{ ok: true } | { ok: false; message: string }> => {
  try {
    const { GoogleGenAI: Client } = await import("@google/genai");
    await new Client({ apiKey }).models.get({ model: "gemini-2.5-flash", config: callOptions() });
    return { ok: true };
  } catch (error) {
    logAiFailure("Key check", error);
    const status = statusOf(error);
    if (status === 400 || status === 401 || status === 403) {
      return { ok: false, message: "Google did not accept this key. Check it and try again." };
    }
    return { ok: false, message: friendlyAiMessage(error) };
  }
};

// --- Schemas ---
// String values, typed through the type-only import, so no runtime import of the SDK remains.
const t = (name: string) => name as Type;
const T = {
  ARRAY: t("ARRAY"),
  OBJECT: t("OBJECT"),
  STRING: t("STRING"),
  INTEGER: t("INTEGER"),
};


const roadmapSchema: Schema = {
  type: T.ARRAY,
  items: {
    type: T.OBJECT,
    properties: {
      week: { type: T.INTEGER },
      subject: { type: T.STRING, description: "Broad subject area (e.g. 'Algorithms', 'Civil Law')" },
      topic: { type: T.STRING, description: "Specific topic (e.g. 'Sorting', 'Torts')" },
      description: { type: T.STRING },
    },
    required: ["week", "subject", "topic", "description"],
  },
};

const recalibrationSchema: Schema = {
  type: T.OBJECT,
  properties: {
    reasoning: { type: T.STRING, description: "Friendly explanation of the changes made." },
    tasks: {
      type: T.ARRAY,
      items: {
        type: T.OBJECT,
        properties: {
          title: { type: T.STRING },
          description: { type: T.STRING },
          durationMinutes: { type: T.INTEGER },
          type: { type: T.STRING, enum: ["CORE", "REVIEW", "OPTIONAL", "RECOVERY"] },
          subject: { type: T.STRING },
          topic: { type: T.STRING },
          dependencyIndices: {
            type: T.ARRAY,
            items: { type: T.INTEGER },
            description: "Optional list of INDICES (0-based) of tasks in this same list that must be completed before this one."
          }
        },
        required: ["title", "description", "durationMinutes", "type", "subject", "topic"],
      },
    },
  },
  required: ["reasoning", "tasks"],
};

const resourcesSchema: Schema = {
  type: T.ARRAY,
  items: {
    type: T.OBJECT,
    properties: {
      title: { type: T.STRING },
      type: { type: T.STRING, enum: ["VIDEO", "ARTICLE", "DOCS"] },
      summary: { type: T.STRING },
    },
    required: ["title", "type", "summary"],
  },
};

const courseAnalysisSchema: Schema = {
  type: T.OBJECT,
  properties: {
    description: { type: T.STRING, description: "A concise 1-sentence summary of what this course covers." },
    keyTopics: { type: T.ARRAY, items: { type: T.STRING }, description: "List of 3-5 main topics covered." },
    relevanceToGoal: { type: T.STRING, description: "Explain why this course is important for the student's main goal." },
    importanceScore: { type: T.STRING, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
    scheduleSuggestion: { type: T.STRING, description: "Inferred schedule if present (e.g. 'Mondays and Wednesdays'), else empty." }
  },
  required: ["description", "keyTopics", "relevanceToGoal", "importanceScore"]
};

const taskParserSchema: Schema = {
  type: T.OBJECT,
  properties: {
    title: { type: T.STRING },
    subject: { type: T.STRING },
    topic: { type: T.STRING },
    durationMinutes: { type: T.INTEGER },
    type: { type: T.STRING, enum: ["CORE", "REVIEW", "OPTIONAL"] },
    description: { type: T.STRING }
  },
  required: ["title", "subject", "topic", "durationMinutes", "type", "description"]
};

// --- AI response shapes ---

export interface GeneratedRoadmapItem {
  week: number;
  subject: string;
  topic: string;
  description: string;
}

export interface GeneratedTask {
  title: string;
  description: string;
  durationMinutes: number;
  type: Task['type'];
  subject: string;
  topic: string;
  dependencyIndices?: number[];
}

export interface CourseAnalysis {
  description: string;
  keyTopics: string[];
  relevanceToGoal: string;
  importanceScore: NonNullable<Course['importanceScore']>;
  scheduleSuggestion?: string;
}

// --- Validation of AI output (pure, exported for tests) ---

export const MIN_TASK_MINUTES = 5;
export const MAX_TASK_MINUTES = 240;
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 600;

/** Rounds to an integer and clamps into [min, max]; non-numbers use the fallback. */
export const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n)) return Math.min(max, Math.max(min, fallback));
  return Math.min(max, Math.max(min, Math.round(n)));
};

const text = (max: number) => z.string().transform(s => s.trim().slice(0, max));
const requiredText = (max: number) => text(max).refine(s => s.length > 0, 'required');
const textOr = (max: number, fallback: string) => text(max).transform(s => s || fallback).catch(fallback);

const TASK_TYPES = ['CORE', 'REVIEW', 'OPTIONAL', 'RECOVERY'] as const;

const taskSchema = z.object({
  title: requiredText(TITLE_MAX),
  description: textOr(DESCRIPTION_MAX, ''),
  durationMinutes: z.unknown().optional().transform(v => clampInt(v, MIN_TASK_MINUTES, MAX_TASK_MINUTES, 30)),
  type: z.enum(TASK_TYPES).catch('CORE'),
  subject: textOr(TITLE_MAX, 'General'),
  topic: textOr(TITLE_MAX, 'General'),
  dependencyIndices: z.array(z.unknown()).max(50).optional().catch(undefined),
});

/** Keeps the items that pass, drops the rest. Never throws. */
const keepValid = <T>(schema: z.ZodType<T>, raw: unknown): T[] => {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    const r = schema.safeParse(item);
    if (r.success) out.push(r.data);
  }
  return out;
};

/** Parses a list of generated tasks. Dependency indices that point outside the list are removed. */
export const parseGeneratedTasks = (raw: unknown): GeneratedTask[] => {
  const tasks = keepValid(taskSchema, raw).map(t => ({ ...t })) as GeneratedTask[];
  return tasks.map(t => {
    if (!t.dependencyIndices) return t;
    const deps = (t.dependencyIndices as unknown[]).filter(
      (i): i is number => typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < tasks.length,
    );
    const { dependencyIndices: _drop, ...rest } = t;
    void _drop;
    return deps.length > 0 ? { ...rest, dependencyIndices: deps } : rest;
  });
};

export const parseRecalibration = (raw: unknown): { tasks: GeneratedTask[]; reasoning: string } => {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const reasoning = typeof obj.reasoning === 'string' ? obj.reasoning.trim().slice(0, DESCRIPTION_MAX) : '';
  return { tasks: parseGeneratedTasks(obj.tasks), reasoning };
};

const roadmapItemSchema = z.object({
  week: z.unknown().optional().transform(v => clampInt(v, 1, 52, 1)),
  subject: requiredText(TITLE_MAX),
  topic: requiredText(TITLE_MAX),
  description: textOr(DESCRIPTION_MAX, ''),
});

export const parseRoadmap = (raw: unknown): GeneratedRoadmapItem[] => keepValid(roadmapItemSchema, raw);

const resourceSchema = z.object({
  title: requiredText(TITLE_MAX),
  type: z.enum(['VIDEO', 'ARTICLE', 'DOCS']).catch('ARTICLE'),
  summary: textOr(DESCRIPTION_MAX, ''),
});

export const parseResources = (raw: unknown): StudyResource[] => keepValid(resourceSchema, raw).slice(0, 10);

const courseAnalysisSchema_ = z.object({
  description: textOr(DESCRIPTION_MAX, ''),
  keyTopics: z.array(z.unknown()).catch([]).transform(arr =>
    arr.filter((x): x is string => typeof x === 'string').map(s => s.trim().slice(0, TITLE_MAX)).filter(Boolean).slice(0, 10)),
  relevanceToGoal: textOr(DESCRIPTION_MAX, ''),
  importanceScore: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).catch('MEDIUM'),
  scheduleSuggestion: textOr(TITLE_MAX, ''),
});

/** Returns null when the response is not an object or carries no usable summary. */
export const parseCourseAnalysis = (raw: unknown): CourseAnalysis | null => {
  const r = courseAnalysisSchema_.safeParse(raw);
  if (!r.success) return null;
  if (!r.data.description && r.data.keyTopics.length === 0 && !r.data.relevanceToGoal) return null;
  return r.data;
};

const parsedTaskSchema = z.object({
  title: requiredText(TITLE_MAX),
  subject: textOr(TITLE_MAX, 'General'),
  topic: textOr(TITLE_MAX, 'General'),
  durationMinutes: z.unknown().optional().transform(v => clampInt(v, MIN_TASK_MINUTES, MAX_TASK_MINUTES, 30)),
  type: z.enum(['CORE', 'REVIEW', 'OPTIONAL']).catch('CORE'),
  description: textOr(DESCRIPTION_MAX, ''),
});

/** Returns null when the response is not an object with a usable title. */
export const parseParsedTask = (raw: unknown): Partial<Task> | null => {
  const r = parsedTaskSchema.safeParse(raw);
  return r.success ? r.data : null;
};

/** Parses the model's JSON text; throws AiRequestError when it is empty or not JSON. */
export const parseJsonText = (raw: string | undefined | null): unknown => {
  if (!raw) throw new AiRequestError('The AI returned an empty response. Please try again.');
  try {
    return JSON.parse(raw);
  } catch {
    throw new AiRequestError('The AI returned an unreadable response. Please try again.');
  }
};

// --- Services ---
// Every service throws on failure (AiKeyMissingError when there is no key, AiRequestError
// otherwise, with a user-safe message). None returns fake data: callers show the error
// and leave the user's data unchanged.

export interface RoadmapOptions {
  /** Exam day as YYYY-MM-DD; lets the AI size the roadmap to the time left. */
  examDateKey?: string | null;
  /** Number of weekly phases to produce (default 4). */
  weeks?: number;
}

/**
 * Asks Gemini for a weekly roadmap. Throws when there is no key or the call fails;
 * the caller falls back to the deterministic starter plan (src/domain/planner/starterPlan.ts).
 */
export const generateInitialRoadmap = async (
  profile: UserProfile,
  options: RoadmapOptions = {},
): Promise<GeneratedRoadmapItem[]> => {
  const modelId = "gemini-3-pro-preview"; // High reasoning for roadmap
  const weeks = Math.min(12, Math.max(1, Math.round(options.weeks ?? 4)));

  const coursesContext = profile.courses.length > 0
    ? `The student is taking these classes: ${profile.courses.map(c => `${c.name} (${c.description || ''})`).join(', ')}.`
    : "";

  const syllabusContext = profile.syllabus
    ? `The student's syllabus (from the official exam notification, use these topics and do not invent others): "${profile.syllabus}".`
    : "No syllabus provided. Generate a standard industry/academic curriculum for this goal.";

  const dateContext = options.examDateKey
    ? `The exam is on ${options.examDateKey}. Spread the syllabus so it is covered before that date.`
    : "";

  const prompt = `
    Create a ${weeks}-week high-level learning roadmap (one item per week, week numbers 1 to ${weeks}) for a student with the following profile:
    Goal: ${profile.mainGoal}
    Level: ${profile.experienceLevel}
    Available Hours/Day: ${profile.availabilityHours}
    
    ${coursesContext}
    ${syllabusContext}
    ${dateContext}

    Ensure you categorize items by 'Subject' (broad category) and 'Topic' (specifics).
    Focus on a logical progression.
  `;

  return guarded("Roadmap generation", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        ...callOptions(),
        responseMimeType: "application/json",
        responseSchema: roadmapSchema,
        thinkingConfig: { thinkingBudget: 1024 } // Use thinking for better planning
      },
    });
    const items = parseRoadmap(parseJsonText(response.text));
    if (items.length === 0) throw new AiRequestError("The AI returned no usable roadmap items. Please try again.");
    return items;
  });
};

export const analyzeCourseContent = async (courseName: string, rawContext: string, userGoal: string): Promise<CourseAnalysis> => {
  const modelId = "gemini-3-pro-preview";

  const prompt = `
    Analyze the following course context (syllabus, brochure, or description) for the course "${courseName}".
    The student's main goal is: "${userGoal}".

    Extract the key info and explain the relevance.

    Context Data:
    "${rawContext.slice(0, 5000)}" 
  `;

  return guarded("Course analysis", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        ...callOptions(),
        responseMimeType: "application/json",
        responseSchema: courseAnalysisSchema
      }
    });
    const analysis = parseCourseAnalysis(parseJsonText(response.text));
    if (!analysis) throw new AiRequestError("The AI could not analyze that text. Try adding more detail.");
    return analysis;
  });
};

export const recalibrateSchedule = async (
  profile: UserProfile,
  currentTasks: Task[],
  backlog: Task[],
  energyLevel: string,
  timeAvailableMinutes: number,
  mode: 'NORMAL' | 'RECOVERY' = 'NORMAL'
): Promise<{ tasks: GeneratedTask[], reasoning: string }> => {
  const modelId = "gemini-3-pro-preview"; // Complex trade-offs

  let specificPrompt = "";

  if (mode === 'RECOVERY') {
    specificPrompt = `
      MODE: RECOVERY PLAN
      The student has fallen behind on classes/tasks: ${JSON.stringify(backlog.map(t => t.title))}.
      Create a SPECIFIC "Recovery Block" (approx 60-90 mins total) that condenses these missed items into high-intensity review summaries.
      DO NOT just list the old tasks. Create NEW tasks named like "Recovery Session: [Topic]" that combine the backlog items intelligently.
      This plan is strictly for catching up.
      `;
  } else {
    specificPrompt = `
      MODE: NORMAL ADAPTATION
      Goal: Replan the rest of the day.
      Rules:
      1. If energy is LOW, focus on "easy wins" or critical reviews. Drop optional tasks.
      2. If energy is HIGH, tackle the hardest backlog item + core work.
      3. Do NOT just append backlog to today. Swap things out. Be forgiving.
      `;
  }

  const prompt = `
    Act as an 'Adaptive Resilience' planner. 
    The student is feeling ${energyLevel} and has ${timeAvailableMinutes} minutes left today.
    
    Current Plan Status:
    ${JSON.stringify(currentTasks.map(t => ({ title: t.title, status: t.status, subject: t.subject })))}
    
    Backlog (Missed from previous days):
    ${JSON.stringify(backlog.map(t => ({ title: t.title, subject: t.subject })))}

    ${specificPrompt}

    Maintain subject continuity where possible.
    If a task clearly depends on another, use dependencyIndices.
    Provide a "reasoning" message that encourages the student.
  `;

  return guarded("Recalibration", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        ...callOptions(),
        responseMimeType: "application/json",
        responseSchema: recalibrationSchema,
      },
    });
    const result = parseRecalibration(parseJsonText(response.text));
    if (result.tasks.length === 0) throw new AiRequestError("The AI did not return a usable plan. Your plan was not changed.");
    return result;
  });
};

export const getStudyResources = async (topic: string, subject?: string): Promise<StudyResource[]> => {
  // Use Flash for speed
  const modelId = "gemini-2.5-flash";
  const context = subject ? `Subject: ${subject}, Topic: ${topic}` : `Topic: ${topic}`;

  const prompt = `Suggested 3 high-quality learning resources (Video, Article, or Docs) for: "${context}". Keep summaries concise.`;

  return guarded("Resource lookup", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        ...callOptions(),
        responseMimeType: "application/json",
        responseSchema: resourcesSchema,
      },
    });
    const items = parseResources(parseJsonText(response.text));
    if (items.length === 0) throw new AiRequestError("The AI returned no usable resources. Please try again.");
    return items;
  });
};

/** Largest note size sent to the AI. */
export const MAX_NOTES_CHARS = 8000;

export const summarizeNotes = async (rawNotes: string, topic: string): Promise<string> => {
  const modelId = "gemini-2.5-flash";
  const notes = rawNotes.slice(0, MAX_NOTES_CHARS);
  const prompt = `Clean up these student notes on "${topic}". format them as clear bullet points and identify 1 action item for next time.\n\nNotes:\n${notes}`;

  return guarded("Note summary", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: callOptions(),
    });
    const summary = response.text?.trim();
    if (!summary) throw new AiRequestError("The AI returned an empty summary. Please try again.");
    return summary;
  });
};

export const parseNaturalLanguageTask = async (input: string, userGoal: string): Promise<Partial<Task>> => {
  const modelId = "gemini-2.5-flash";

  const prompt = `
    Parse this student request into a structured task: "${input}".
    The student's overall goal is: "${userGoal}".
    Infer the subject, topic, and a reasonable duration (default 30 mins) if not specified.
  `;

  return guarded("Task parsing", async () => {
    const response = await (await getAi()).models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        ...callOptions(),
        responseMimeType: "application/json",
        responseSchema: taskParserSchema
      }
    });
    const task = parseParsedTask(parseJsonText(response.text));
    if (!task) throw new AiRequestError("The AI could not turn that into a task. Try rephrasing it.");
    return task;
  });
};
