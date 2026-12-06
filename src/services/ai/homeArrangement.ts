import type { Schema } from '@google/genai';
import {
    ARRANGEMENT_RESPONSE_SCHEMA, ARRANGEMENT_SYSTEM_INSTRUCTION, arrangementUserContent, sanitizeArrangement,
    type HomeArrangement, type UsageSummary,
} from '@/a2ui/surfaces/arrangement';
import { AiRequestError, generateJsonWithSystemInstruction } from '@/services/geminiService';

/**
 * Asks Gemini (the user's own key, browser to Google) to arrange Home. Returns a sanitised
 * arrangement or throws AiRequestError / AiKeyMissingError. Never stores anything itself.
 */
export async function personaliseHome(summary: UsageSummary, signal?: AbortSignal): Promise<HomeArrangement> {
    const { json, model } = await generateJsonWithSystemInstruction('Home personalisation', {
        systemInstruction: ARRANGEMENT_SYSTEM_INSTRUCTION,
        userContent: arrangementUserContent(summary),
        responseSchema: ARRANGEMENT_RESPONSE_SCHEMA as unknown as Schema,
        signal,
    });
    const clean = sanitizeArrangement(json);
    if (!clean) throw new AiRequestError('The AI did not return a usable home layout. Your home is unchanged.');
    return { ...clean, createdAt: Date.now(), model };
}
