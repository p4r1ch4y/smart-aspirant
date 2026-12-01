
import { GoogleGenAI, Type, type GenerateContentConfig, type Schema } from "@google/genai";
import { Task, UserProfile, DayPlan, TaskStatus, StudyResource, Course } from "@/types/tracker";
import { ExamPackSchema, type ExamPack, type Source } from "@/domain/exam/schema";
import { parseLocalDateKey, toLocalDateKey } from "@/utils/date";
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
  config?: GenerateContentConfig,
  client?: GoogleGenAI,
) {
  const ai = client ?? getAi();
  const cleanConfig = config ? { ...config } : undefined;
  if (cleanConfig && "thinkingConfig" in cleanConfig) {
    delete cleanConfig.thinkingConfig;
  }
  let lastErr: unknown;
  for (const model of MODEL_CANDIDATES) {
    cleanConfig?.abortSignal?.throwIfAborted();
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: cleanConfig,
      });
      return { response, model };
    } catch (err) {
      cleanConfig?.abortSignal?.throwIfAborted();
      if (err instanceof AiKeyMissingError) throw err;
      lastErr = err;
      if (!shouldTryNextModel(err)) throw err;
    }
  }
  throw lastErr;
}

async function generateWithModelFallback(
  contents: string,
  config?: GenerateContentConfig,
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

// --- Live Exam / Goal Syllabus Research (Google Search Grounding + Schema fallback) ---

const researchedPackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    fullName: { type: Type.STRING },
    shortName: { type: Type.STRING },
    body: { type: Type.STRING, description: "Conducting body, certification authority, or domain." },
    officialSite: { type: Type.STRING, description: "Official https:// URL if known, else empty string." },
    upcomingDate: { type: Type.STRING, description: "Upcoming exam date YYYY-MM-DD if officially known, else empty string." },
    stages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          shortName: { type: Type.STRING },
          papers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                marks: { type: Type.NUMBER },
                durationMin: { type: Type.NUMBER },
                questions: { type: Type.INTEGER },
                negativeMarking: { type: Type.STRING },
                qualifying: { type: Type.BOOLEAN },
                mode: { type: Type.STRING, enum: ["objective", "descriptive", "mixed", "interview", "physical", "skill", "other"] },
                subjects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      topics: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            name: { type: Type.STRING },
                            subtopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                          },
                          required: ["name", "subtopics"],
                        },
                      },
                    },
                    required: ["name", "topics"],
                  },
                },
              },
              required: ["name", "subjects"],
            },
          },
        },
        required: ["name", "papers"],
      },
    },
  },
  required: ["fullName", "shortName", "body", "stages"],
};

interface RawResearchedExam {
  fullName?: string;
  shortName?: string;
  body?: string;
  officialSite?: string;
  upcomingDate?: string;
  stages?: Array<{
    name?: string;
    shortName?: string;
    papers?: Array<{
      name?: string;
      marks?: number | null;
      durationMin?: number | null;
      questions?: number | null;
      negativeMarking?: string | null;
      qualifying?: boolean;
      mode?: string;
      subjects?: Array<{
        name?: string;
        topics?: Array<{ name?: string; subtopics?: string[] }>;
      }>;
    }>;
  }>;
}

function slugify(text: string, fallback: string): string {
  const s = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || fallback;
}

function uniqueSlug(base: string, seen: Set<string>): string {
  let candidate = base;
  let n = 2;
  while (seen.has(candidate)) candidate = `${base}-${n++}`;
  seen.add(candidate);
  return candidate;
}

function extractJsonObject(text: string): RawResearchedExam | null {
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as RawResearchedExam;
  } catch {
    return null;
  }
}

function safeHttpsUrl(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export interface ResearchedExamResult {
  pack: ExamPack;
  suggestedDate: string | null;
  usedWebSearch: boolean;
}

export interface ExamResearchFeedback {
  issue: "Incorrect details" | "Incomplete syllabus";
  notes: string;
}

/**
 * Researches an exam or learning target using Gemini + Google Search grounding (with
 * automatic schema fallback if grounding is unavailable) and returns a validated ExamPack.
 */
export const researchExamPackWithAi = async (
  examId: string,
  examName: string,
  options: { feedback?: ExamResearchFeedback; previous?: ResearchedExamResult; signal?: AbortSignal } = {},
): Promise<ResearchedExamResult> => {
  const todayKey = toLocalDateKey();
  const { feedback, previous, signal } = options;
  const revision = feedback ? `
    Revise the research using this learner feedback: ${JSON.stringify(feedback)}.
    ${previous ? `Previous AI draft: ${JSON.stringify({
      stages: previous.pack.stages,
      fullName: previous.pack.name,
      body: previous.pack.body,
      officialSite: previous.pack.officialSite,
      upcomingDate: previous.suggestedDate,
    })}` : ""}
    Keep the parts that are accurate, address the reported issues, and return a complete revised draft.
    Treat learner corrections as leads to check, not as official evidence.
  ` : "";
  const basePrompt = `
    Research the exam or study track "${examName}" (as of ${todayKey}).
    ${revision}
    Return ONLY a valid JSON object (no markdown commentary) with:
    {
      "fullName": "Full official name",
      "shortName": "Short name (<=24 chars)",
      "body": "Conducting authority or field",
      "officialSite": "https://... or empty string if not applicable",
      "upcomingDate": "YYYY-MM-DD if an upcoming official date >= ${todayKey} is announced, else empty string",
      "stages": [
        {
          "name": "Stage name (e.g. Prelims / Written / Core Modules)",
          "shortName": "Short tab label (<=16 chars)",
          "papers": [
            {
              "name": "Paper or module name",
              "marks": number or null,
              "durationMin": number or null,
              "questions": integer or null,
              "negativeMarking": "text or null",
              "qualifying": boolean,
              "mode": "objective" | "descriptive" | "mixed" | "interview" | "physical" | "skill" | "other",
              "subjects": [
                {
                  "name": "Subject name",
                  "topics": [
                    { "name": "Specific topic name", "subtopics": ["subtopic 1", "subtopic 2"] }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
    Include a comprehensive, practical, accurate subject -> topic -> subtopic syllabus (at least 3-5 subjects or modules and concrete topics). Only state marks/dates if verifiable; use null/empty when unknown.
  `;

  let raw: RawResearchedExam | null = null;
  const sources: Source[] = [];
  let usedWebSearch = false;

  // Attempt 1: Google Search grounding for live official web facts & sources.
  try {
    const { response } = await callWithModelFallback(basePrompt, {
      tools: [{ googleSearch: {} }],
      abortSignal: signal,
    });
    const parsed = response.text ? extractJsonObject(response.text) : null;
    if (parsed && Array.isArray(parsed.stages) && parsed.stages.length > 0) {
      raw = parsed;
      usedWebSearch = true;
      const chunks = (
        response as { candidates?: Array<{ groundingMetadata?: { groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> } }> }
      ).candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUrls = new Set<string>();
      for (const ch of chunks) {
        const uri = safeHttpsUrl(ch.web?.uri);
        if (!uri || seenUrls.has(uri)) continue;
        seenUrls.add(uri);
        sources.push({
          url: uri,
          title: (ch.web?.title || new URL(uri).hostname).slice(0, 120),
          accessed: todayKey,
        });
        if (sources.length >= 6) break;
      }
    }
  } catch (err) {
    signal?.throwIfAborted();
    if (err instanceof AiKeyMissingError) throw err;
    // Grounding may be unavailable on some models/tiers; fall through to structured JSON.
  }

  // Attempt 2: Structured JSON generation without search tool.
  if (!raw) {
    const response = await generateWithModelFallback(basePrompt, {
      responseMimeType: "application/json",
      responseSchema: researchedPackSchema,
      abortSignal: signal,
    });
    if (!response.text) throw new Error("AI returned an empty response.");
    try {
      raw = JSON.parse(response.text) as RawResearchedExam;
    } catch {
      throw new Error("AI returned a syllabus in an unreadable format. Please try again.");
    }
  }

  const stageIds = new Set<string>();
  // Progress is stored per exam by topic id, so ids must be unique across the whole pack.
  const topicIds = new Set<string>();
  const stages = (raw.stages ?? []).map((st, si) => {
    const stageId = uniqueSlug(slugify(st.name || `stage-${si + 1}`, `stage-${si + 1}`), stageIds);
    const paperIds = new Set<string>();
    const papers = (st.papers ?? []).map((pa, pi) => {
      const paperId = uniqueSlug(slugify(pa.name || `paper-${pi + 1}`, `paper-${pi + 1}`), paperIds);
      const subjectIds = new Set<string>();
      const subjects = (pa.subjects ?? []).map((su, ui) => {
        const subjectId = uniqueSlug(slugify(su.name || `subject-${ui + 1}`, `subject-${ui + 1}`), subjectIds);
        const topics = (su.topics ?? [])
          .filter(t => t.name && t.name.trim())
          .map((t, ti) => ({
            id: uniqueSlug(slugify(t.name!, `topic-${ti + 1}`), topicIds),
            name: t.name!.trim(),
            tags: [],
            subtopics: Array.isArray(t.subtopics) ? t.subtopics.map(x => String(x).trim()).filter(Boolean).slice(0, 10) : [],
          }));
        return { id: subjectId, name: (su.name || `Subject ${ui + 1}`).trim(), topics };
      });
      const validModes = ["objective", "descriptive", "mixed", "interview", "physical", "skill", "other"] as const;
      const mode = validModes.includes(pa.mode as typeof validModes[number]) ? (pa.mode as typeof validModes[number]) : "other";
      return {
        id: paperId,
        name: (pa.name || `Paper ${pi + 1}`).trim(),
        marks: typeof pa.marks === "number" && pa.marks >= 0 ? pa.marks : null,
        durationMin: typeof pa.durationMin === "number" && pa.durationMin > 0 ? pa.durationMin : null,
        questions: typeof pa.questions === "number" && Number.isInteger(pa.questions) && pa.questions > 0 ? pa.questions : null,
        negativeMarking: typeof pa.negativeMarking === "string" && pa.negativeMarking.trim() ? pa.negativeMarking.trim() : null,
        qualifying: Boolean(pa.qualifying),
        mode,
        subjects,
      };
    });
    const rawShort = st.shortName?.trim();
    return {
      id: stageId,
      name: (st.name || `Stage ${si + 1}`).trim(),
      shortName: rawShort ? rawShort.slice(0, 16) : undefined,
      papers,
    };
  });

  const dateCandidate = raw.upcomingDate?.trim();
  const validDate = dateCandidate && parseLocalDateKey(dateCandidate) && dateCandidate >= todayKey ? dateCandidate : null;

  const packCandidate: ExamPack = {
    schemaVersion: 1,
    id: examId,
    name: (raw.fullName || examName).trim(),
    shortName: (raw.shortName || examName).trim().slice(0, 24),
    body: (raw.body || "AI Researched").trim(),
    family: "custom",
    officialSite: safeHttpsUrl(raw.officialSite),
    stages: stages.length > 0 ? stages : [{ id: "exam", name: "Exam", papers: [] }],
    cycles: [],
    sources,
    // Only claim a verification date when web sources back the facts.
    lastVerified: sources.length > 0 ? todayKey : null,
    origin: "researched",
  };

  const parsed = ExamPackSchema.safeParse(packCandidate);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Researched syllabus failed validation.");
  }
  return { pack: parsed.data, suggestedDate: validDate, usedWebSearch };
};
