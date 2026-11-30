
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Task, UserProfile, DayPlan, TaskStatus, StudyResource, Course } from "@/types/tracker";

import { AiKeyMissingError, getGeminiKey } from "@/services/ai/keyStore";

// The client is built per call from the user's own key, which stays in this
// browser (see keyStore.ts). No key is ever bundled into the app.
const getAi = (): GoogleGenAI => {
  const apiKey = getGeminiKey();
  if (!apiKey) throw new AiKeyMissingError();
  return new GoogleGenAI({ apiKey });
};

const MODEL_CANDIDATES = [
  "gemini-flash-latest",
  "gemini-3.8-flash",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash",
] as const;

function formatGeminiError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message.slice(0, 400);
  } catch {
    // Not raw JSON, fall through.
  }
  return raw.slice(0, 400);
}

function isInvalidKeyError(error: unknown): boolean {
  const msg = formatGeminiError(error).toLowerCase();
  return (
    msg.includes("api key not valid") ||
    msg.includes("api_key_invalid") ||
    msg.includes("invalid api key") ||
    msg.includes("key expired") ||
    msg.includes("permission_denied")
  );
}

function isTransientCapacityError(error: unknown): boolean {
  const msg = formatGeminiError(error).toLowerCase();
  return (
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("try again later") ||
    msg.includes("temporarily") ||
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("429") ||
    msg.includes("rate limit")
  );
}

function shouldTryNextModel(error: unknown): boolean {
  if (isInvalidKeyError(error)) return false;
  const msg = formatGeminiError(error).toLowerCase();
  return (
    isTransientCapacityError(error) ||
    msg.includes("no longer available") ||
    msg.includes("not found") ||
    msg.includes("not supported") ||
    msg.includes("deprecated")
  );
}

/**
 * Runs generateContent across MODEL_CANDIDATES (defaulting to gemini-flash-latest)
 * using the provided client or the saved browser key.
 */
async function callWithModelFallback(
  contents: string,
  config?: Record<string, unknown>,
  client?: GoogleGenAI,
) {
  const ai = client ?? getAi();
  const cleanConfig = config ? { ...config } : undefined;
  if (cleanConfig && "thinkingConfig" in cleanConfig) {
    delete cleanConfig.thinkingConfig;
  }
  let lastErr: unknown;
  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: cleanConfig,
      });
      return { response, model };
    } catch (err) {
      if (err instanceof AiKeyMissingError) throw err;
      lastErr = err;
      if (!shouldTryNextModel(err)) throw err;
    }
  }
  throw lastErr;
}

async function generateWithModelFallback(
  contents: string,
  config?: Record<string, unknown>,
) {
  const { response } = await callWithModelFallback(contents, config);
  return response;
}

export type GeminiKeyTestResult =
  | { ok: true; model: string; reply: string }
  | { ok: false; transient?: boolean; message: string };

/** Runs a live generateContent call (e.g. "hi") so the user sees an actual AI response. */
export const testGeminiKeyWithPrompt = async (
  apiKey: string,
  prompt = "Hi! Reply in one short friendly sentence to confirm this Gemini API key is working.",
): Promise<GeminiKeyTestResult> => {
  try {
    const client = new GoogleGenAI({ apiKey });
    const { response, model } = await callWithModelFallback(prompt.trim() || "Hi", undefined, client);
    const reply = (response.text ?? "").trim();
    if (!reply) {
      return { ok: false, message: "Connected to Gemini, but received an empty response." };
    }
    return { ok: true, model, reply };
  } catch (error) {
    return {
      ok: false,
      transient: isTransientCapacityError(error),
      message: formatGeminiError(error),
    };
  }
};

/** Checks a key with a live test prompt before the user saves it. */
export const testGeminiKey = async (apiKey: string): Promise<GeminiKeyTestResult> => {
  return testGeminiKeyWithPrompt(apiKey);
};

// --- Schemas ---

const roadmapSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      week: { type: Type.INTEGER },
      subject: { type: Type.STRING, description: "Broad subject area (e.g. 'Algorithms', 'Civil Law')" },
      topic: { type: Type.STRING, description: "Specific topic (e.g. 'Sorting', 'Torts')" },
      description: { type: Type.STRING },
    },
    required: ["week", "subject", "topic", "description"],
  },
};

const recalibrationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reasoning: { type: Type.STRING, description: "Friendly explanation of the changes made." },
    tasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          durationMinutes: { type: Type.INTEGER },
          type: { type: Type.STRING, enum: ["CORE", "REVIEW", "OPTIONAL", "RECOVERY"] },
          subject: { type: Type.STRING },
          topic: { type: Type.STRING },
          dependencyIndices: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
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
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      type: { type: Type.STRING, enum: ["VIDEO", "ARTICLE", "DOCS"] },
      summary: { type: Type.STRING },
    },
    required: ["title", "type", "summary"],
  },
};

const courseAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    description: { type: Type.STRING, description: "A concise 1-sentence summary of what this course covers." },
    keyTopics: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of 3-5 main topics covered." },
    relevanceToGoal: { type: Type.STRING, description: "Explain why this course is important for the student's main goal." },
    importanceScore: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
    scheduleSuggestion: { type: Type.STRING, description: "Inferred schedule if present (e.g. 'Mondays and Wednesdays'), else empty." }
  },
  required: ["description", "keyTopics", "relevanceToGoal", "importanceScore"]
};

const taskParserSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    subject: { type: Type.STRING },
    topic: { type: Type.STRING },
    durationMinutes: { type: Type.INTEGER },
    type: { type: Type.STRING, enum: ["CORE", "REVIEW", "OPTIONAL"] },
    description: { type: Type.STRING }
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

// --- Services ---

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

  const response = await generateWithModelFallback(prompt, {
    responseMimeType: "application/json",
    responseSchema: roadmapSchema,
    thinkingConfig: { thinkingBudget: 1024 } // Use thinking for better planning
  });

  if (!response.text) throw new Error("Empty response from AI");
  const parsed = JSON.parse(response.text) as GeneratedRoadmapItem[];
  if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("AI returned no roadmap items");
  return parsed;
};

export const analyzeCourseContent = async (courseName: string, rawContext: string, userGoal: string): Promise<Partial<Course>> => {
  const prompt = `
    Analyze the following course context (syllabus, brochure, or description) for the course "${courseName}".
    The student's main goal is: "${userGoal}".

    Extract the key info and explain the relevance.

    Context Data:
    "${rawContext.slice(0, 5000)}" 
  `;

  try {
    const response = await generateWithModelFallback(prompt, {
      responseMimeType: "application/json",
      responseSchema: courseAnalysisSchema
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Course analysis failed", error);
    return {
      description: "Could not analyze context.",
      relevanceToGoal: "Analysis failed.",
      importanceScore: "MEDIUM",
      keyTopics: []
    };
  }
};

export const recalibrateSchedule = async (
  profile: UserProfile,
  currentTasks: Task[],
  backlog: Task[],
  energyLevel: string,
  timeAvailableMinutes: number,
  mode: 'NORMAL' | 'RECOVERY' = 'NORMAL'
): Promise<{ tasks: GeneratedTask[], reasoning: string }> => {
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

  try {
    const response = await generateWithModelFallback(prompt, {
      responseMimeType: "application/json",
      responseSchema: recalibrationSchema,
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Recalibration failed", error);
    const reason = error instanceof AiKeyMissingError
      ? "No Gemini API key is saved in this browser yet. Add & test your key to enable AI adaptation."
      : `AI planner error (${formatGeminiError(error)}). Using a simple review block for now.`;
    return {
      reasoning: reason,
      tasks: [
        { title: "Quick Review", description: "Review missed concepts", durationMinutes: 15, type: "REVIEW", subject: "General", topic: "Review" }
      ]
    };
  }
};

export const getStudyResources = async (topic: string, subject?: string): Promise<StudyResource[]> => {
  const context = subject ? `Subject: ${subject}, Topic: ${topic}` : `Topic: ${topic}`;

  const prompt = `Suggested 3 high-quality learning resources (Video, Article, or Docs) for: "${context}". Keep summaries concise.`;

  try {
    const response = await generateWithModelFallback(prompt, {
      responseMimeType: "application/json",
      responseSchema: resourcesSchema,
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Resource fetch failed", error);
    return [];
  }
};

export const summarizeNotes = async (rawNotes: string, topic: string): Promise<string> => {
  const prompt = `Clean up these student notes on "${topic}". format them as clear bullet points and identify 1 action item for next time.\n\nNotes:\n${rawNotes}`;

  try {
    const response = await generateWithModelFallback(prompt);
    return response.text || rawNotes;
  } catch {
    return rawNotes;
  }
};

export const parseNaturalLanguageTask = async (input: string, userGoal: string): Promise<Partial<Task>> => {
  const prompt = `
    Parse this student request into a structured task: "${input}".
    The student's overall goal is: "${userGoal}".
    Infer the subject, topic, and a reasonable duration (default 30 mins) if not specified.
  `;

  try {
    const response = await generateWithModelFallback(prompt, {
      responseMimeType: "application/json",
      responseSchema: taskParserSchema
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("Failed to parse");
  } catch (e) {
    // Fallback
    return {
      title: input,
      durationMinutes: 30,
      type: 'CORE',
      subject: 'General',
      topic: 'General',
      description: 'Manually added task'
    };
  }
};
