// Planner AI calls. Each call sends the smallest context that works (topic ids, names, counts,
// minutes), keeps instructions in the system role and user text inside <user_data>, validates
// every answer, and caches the last result per kind in settings so a repeat tap costs nothing.
import type { Schema, Type } from "@google/genai";
import { getSetting, setSetting } from "@/db/repo";
import { parseLocalDateKey } from "@/utils/date";
import { generateJsonWithSystemInstruction, systemInstructionOf, untrustedData } from "@/services/geminiService";

export const AI_CACHE_KEY = "planner.ai.cache";
export const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** Most topics sent in one call, so a large syllabus cannot blow up the prompt. */
export const MAX_PACK_TOPICS = 60;

const t = (name: string) => name as Type;
const T = { ARRAY: t("ARRAY"), OBJECT: t("OBJECT"), STRING: t("STRING"), INTEGER: t("INTEGER") };

export interface PackTopic {
  id: string;
  name: string;
  subject: string;
}
export type AiKind = "task" | "plan" | "timetable" | "why";

const isValidDateKey = (k: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(k) && parseLocalDateKey(k) !== null;
const clampMinutes = (v: unknown, fallback = 30): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(240, Math.max(5, Math.round(n))) : fallback;
};
const clip = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const asObject = (raw: unknown): Record<string, unknown> =>
  raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};

// ---------- Validators (pure) ----------

export interface AiTask {
  title: string;
  minutes: number;
  dateKey: string | null;
  subject: string;
}
/** A parsed quick-add task, or null when there is no usable title. A bad date becomes null. */
export const parsePlannerTask = (raw: unknown): AiTask | null => {
  const o = asObject(raw);
  const title = clip(o.title, 120);
  if (!title) return null;
  const date = clip(o.dateKey, 10);
  return { title, minutes: clampMinutes(o.minutes), dateKey: isValidDateKey(date) ? date : null, subject: clip(o.subject, 80) || "General" };
};

export interface PlanItem {
  topicId: string;
  minutes: number;
  reason: string;
}
export interface PlanSuggestion {
  items: PlanItem[];
  note: string;
}
/** Keeps only items that point at a topic id from the pack (each once), up to `maxItems`. */
export const parsePlanSuggestion = (raw: unknown, packIds: ReadonlySet<string>, maxItems = 5): PlanSuggestion => {
  const o = asObject(raw);
  const seen = new Set<string>();
  const items: PlanItem[] = [];
  for (const it of Array.isArray(o.items) ? o.items : []) {
    const r = asObject(it);
    const topicId = typeof r.topicId === "string" ? r.topicId : "";
    if (!packIds.has(topicId) || seen.has(topicId)) continue;
    seen.add(topicId);
    items.push({ topicId, minutes: clampMinutes(r.minutes), reason: clip(r.reason, 160) });
    if (items.length >= maxItems) break;
  }
  return { items, note: clip(o.note, 200) };
};

export interface TimetableEntry {
  dateKey: string;
  topicId: string;
  minutes: number;
}
/** A pasted timetable checked against the pack: unknown topic ids and invalid dates are dropped. */
export const parseTimetable = (raw: unknown, packIds: ReadonlySet<string>, maxEntries = 100): TimetableEntry[] => {
  const o = asObject(raw);
  const out: TimetableEntry[] = [];
  for (const it of Array.isArray(o.entries) ? o.entries : []) {
    const r = asObject(it);
    const topicId = typeof r.topicId === "string" ? r.topicId : "";
    const dateKey = clip(r.dateKey, 10);
    if (!packIds.has(topicId) || !isValidDateKey(dateKey)) continue;
    out.push({ dateKey, topicId, minutes: clampMinutes(r.minutes) });
    if (out.length >= maxEntries) break;
  }
  return out;
};

export const WHY_MAX = 200;
/** One short sentence; empty when the model returned nothing usable. */
export const parseWhyNote = (raw: unknown): string => {
  const o = asObject(raw);
  return clip(o.note, WHY_MAX);
};

// ---------- Cache ----------

interface CacheEntry {
  key: string;
  at: number;
  value: unknown;
}
type CacheFile = Partial<Record<AiKind, CacheEntry>>;

/** Small stable hash of the call's input, used as the cache key. */
export const cacheKeyOf = (input: unknown): string => {
  const s = JSON.stringify(input);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${s.length}:${(h >>> 0).toString(36)}`;
};

async function cached<V>(kind: AiKind, input: unknown, run: () => Promise<V>, now: number = Date.now()): Promise<V> {
  const key = cacheKeyOf(input);
  const file = await getSetting<CacheFile>(AI_CACHE_KEY, {});
  const hit = file[kind];
  if (hit && hit.key === key && now - hit.at < CACHE_MAX_AGE_MS) return hit.value as V;
  const value = await run();
  await setSetting(AI_CACHE_KEY, { ...file, [kind]: { key, at: now, value } });
  return value;
}

// ---------- Schemas ----------

const taskSchema: Schema = {
  type: T.OBJECT,
  properties: {
    title: { type: T.STRING },
    minutes: { type: T.INTEGER },
    dateKey: { type: T.STRING, description: "YYYY-MM-DD, or empty string if none." },
    subject: { type: T.STRING },
  },
  required: ["title", "minutes", "dateKey", "subject"],
};
const planSchema: Schema = {
  type: T.OBJECT,
  properties: {
    items: {
      type: T.ARRAY,
      items: {
        type: T.OBJECT,
        properties: { topicId: { type: T.STRING }, minutes: { type: T.INTEGER }, reason: { type: T.STRING } },
        required: ["topicId", "minutes", "reason"],
      },
    },
    note: { type: T.STRING },
  },
  required: ["items", "note"],
};
const timetableSchema: Schema = {
  type: T.OBJECT,
  properties: {
    entries: {
      type: T.ARRAY,
      items: {
        type: T.OBJECT,
        properties: { dateKey: { type: T.STRING }, topicId: { type: T.STRING }, minutes: { type: T.INTEGER } },
        required: ["dateKey", "topicId", "minutes"],
      },
    },
  },
  required: ["entries"],
};
const whySchema: Schema = {
  type: T.OBJECT,
  properties: { note: { type: T.STRING } },
  required: ["note"],
};

const packFields = (topics: readonly PackTopic[]) =>
  topics.slice(0, MAX_PACK_TOPICS).map(p => ({ id: p.id.slice(0, 80), name: p.name.slice(0, 80), subject: p.subject.slice(0, 60) }));
const idsOf = (topics: readonly PackTopic[]) => new Set(topics.slice(0, MAX_PACK_TOPICS).map(p => p.id.slice(0, 80)));

// ---------- Calls ----------

/** Quick-add fallback when the local parser returns null. `today` lets the model resolve "tomorrow". */
export async function aiParseTask(input: string, today: string, signal?: AbortSignal): Promise<AiTask> {
  const request = input.slice(0, 300);
  return cached("task", { request, today }, async () => {
    const { json } = await generateJsonWithSystemInstruction("Planner task parsing", {
      systemInstruction: systemInstructionOf(
        "Turn the student's request in the data into one study task.",
        "Use todayDate to resolve relative dates into YYYY-MM-DD, or an empty string if no day is given. Default 30 minutes.",
      ),
      userContent: untrustedData({ request, todayDate: today }),
      responseSchema: taskSchema,
      thinking: "off",
      signal,
    });
    const task = parsePlannerTask(json);
    if (!task) throw new Error("no usable task");
    return task;
  });
}

/** Suggests up to five topics for today. Sends ids, names and counts only. */
export async function aiSuggestPlan(
  input: { topics: readonly PackTopic[]; dailyMinutes: number; daysToExam: number | null; energy: "low" | "normal" },
  signal?: AbortSignal,
): Promise<PlanSuggestion> {
  const fields = { topics: packFields(input.topics), dailyMinutes: input.dailyMinutes, daysToExam: input.daysToExam, energy: input.energy };
  return cached("plan", fields, async () => {
    const { json } = await generateJsonWithSystemInstruction("Planner suggestion", {
      systemInstruction: systemInstructionOf(
        "Pick up to 5 topics for the student's day from the topics list in the data, in study order.",
        "Use only topicId values from that list. Keep total minutes within dailyMinutes. For low energy pick fewer, lighter items.",
        "Give a short reason per item and one calm sentence in note. Never use alarming words.",
      ),
      userContent: untrustedData(fields),
      responseSchema: planSchema,
      thinking: "low",
      signal,
    });
    return parsePlanSuggestion(json, idsOf(input.topics));
  });
}

/** Reads a pasted timetable and maps it to pack topics. Unmatched lines are dropped. */
export async function aiReadTimetable(
  input: { text: string; topics: readonly PackTopic[]; today: string },
  signal?: AbortSignal,
): Promise<TimetableEntry[]> {
  const fields = { timetable: input.text.slice(0, 3000), topics: packFields(input.topics), todayDate: input.today };
  return cached("timetable", fields, async () => {
    const { json } = await generateJsonWithSystemInstruction("Planner timetable", {
      systemInstruction: systemInstructionOf(
        "Map each line of the pasted timetable in the data to the closest topic in the topics list.",
        "Use only topicId values from that list and dates as YYYY-MM-DD resolved from todayDate. Skip lines you cannot match.",
      ),
      userContent: untrustedData(fields),
      responseSchema: timetableSchema,
      thinking: "low",
      signal,
    });
    return parseTimetable(json, idsOf(input.topics));
  });
}

/** One short sentence on why a topic is on today's list. */
export async function aiWhyNote(
  input: { topic: string; kind: "review" | "new"; daysSince: number | null },
  signal?: AbortSignal,
): Promise<string> {
  const fields = { topic: input.topic.slice(0, 80), kind: input.kind, daysSinceLastStudied: input.daysSince };
  return cached("why", fields, async () => {
    const { json } = await generateJsonWithSystemInstruction("Planner why-note", {
      systemInstruction: systemInstructionOf(
        `Write one friendly sentence of at most ${WHY_MAX} characters on why this topic is on today's list.`,
        "A review means spaced repetition. Be encouraging and never alarming.",
      ),
      userContent: untrustedData(fields),
      responseSchema: whySchema,
      thinking: "off",
      signal,
    });
    const note = parseWhyNote(json);
    if (!note) throw new Error("empty note");
    return note;
  });
}
