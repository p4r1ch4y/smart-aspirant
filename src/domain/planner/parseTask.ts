import { addDaysToKey } from '@/domain/exam/revision';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';

export interface ParsedTask {
    title: string;
    minutes: number;
    dateKey: string;
    subject: string;
}

export const DEFAULT_TASK_MINUTES = 30;
const MAX_MINUTES = 12 * 60;
const DURATION = /^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)$/i;
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function minutesOf(token: string): number | null {
    const m = DURATION.exec(token);
    if (!m) return null;
    const value = Number(m[1]);
    const minutes = /^h/i.test(m[2]) ? Math.round(value * 60) : Math.round(value);
    return minutes >= 1 && minutes <= MAX_MINUTES ? minutes : null;
}

function dateOf(token: string, todayKey: string): string | null {
    const t = token.toLowerCase();
    if (t === 'today') return todayKey;
    if (t === 'tomorrow' || t === 'tmrw') return addDaysToKey(todayKey, 1);
    const day = WEEKDAYS.findIndex(w => t === w || t === w.slice(0, 3));
    if (day >= 0) {
        const today = parseLocalDateKey(todayKey);
        if (!today) return null;
        const ahead = ((day - today.getDay() + 7) % 7) || 7;
        return addDaysToKey(todayKey, ahead);
    }
    return null;
}

/**
 * Reads quick entries such as "tomorrow 30m polity" or "today 1h economy" without AI.
 * Needs a title plus at least a day or a duration; returns null otherwise so the caller can offer AI.
 * Minutes default to 30 and the day to today. Subject is set only when the title is a single word.
 */
export function parseTaskLocal(input: string, todayKey: string = toLocalDateKey()): ParsedTask | null {
    const text = input.trim().replace(/\s+/g, ' ');
    if (!text || text.length > 200) return null;
    let minutes: number | null = null;
    let dateKey: string | null = null;
    const rest: string[] = [];
    const tokens = text.split(' ');
    for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        // "1 h" or "30 min" written with a space
        const joined = tokens[i + 1] ? `${tok} ${tokens[i + 1]}` : '';
        const spaced: number | null = minutes === null && joined ? minutesOf(joined.replace(' ', '')) : null;
        if (spaced !== null && /^\d/.test(tok)) {
            minutes = spaced;
            i++;
            continue;
        }
        const m: number | null = minutes === null ? minutesOf(tok) : null;
        if (m !== null) {
            minutes = m;
            continue;
        }
        const d: string | null = dateKey === null ? dateOf(tok, todayKey) : null;
        if (d !== null) {
            dateKey = d;
            continue;
        }
        rest.push(tok);
    }
    const title = rest.join(' ').replace(/^(for|on|at)\s+/i, '').trim();
    if (!title || (minutes === null && dateKey === null)) return null;
    return {
        title,
        minutes: minutes ?? DEFAULT_TASK_MINUTES,
        dateKey: dateKey ?? todayKey,
        subject: rest.length === 1 ? title : '',
    };
}
