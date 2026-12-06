import { DayPlan } from '@/types/tracker';
import { parseLocalDateKey, toLocalDateKey } from '@/utils/date';

const formatDateToICS = (date: Date) => {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
};

/** Escapes a TEXT value per RFC 5545 section 3.3.11 (backslash, semicolon, comma, newline). */
export const escapeIcsText = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');

const encoder = new TextEncoder();

/** Folds a content line so no line exceeds 75 octets (RFC 5545 section 3.1). Never splits a character. */
export const foldIcsLine = (line: string): string => {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let currentBytes = 0;
  // The first line may hold 75 octets; continuation lines start with a space, leaving 74.
  let limit = 75;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (currentBytes + size > limit) {
      parts.push(current);
      current = '';
      currentBytes = 0;
      limit = 74;
    }
    current += ch;
    currentBytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
};

/** The local day a plan belongs to. Accepts `YYYY-MM-DD` keys and full ISO timestamps. */
const planDayStart = (plan: DayPlan): Date => {
  const fromKey = parseLocalDateKey(plan.date);
  if (fromKey) return fromKey;
  const parsed = new Date(plan.date);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const eventsFor = (plan: DayPlan, now: Date): string[] => {
  const events: string[] = [];

  const planDay = planDayStart(plan);
  const dayKey = toLocalDateKey(planDay);

  // Today's plan starts at the next full hour; any other day starts at 9 AM on that day.
  // Compare the full local day key, so the same day and month in another year is not "today".
  let currentTime: Date;
  if (dayKey === toLocalDateKey(now)) {
    currentTime = new Date(now);
    if (currentTime.getMinutes() > 0 || currentTime.getSeconds() > 0) {
      currentTime.setHours(currentTime.getHours() + 1, 0, 0, 0);
    }
  } else {
    currentTime = new Date(planDay);
    currentTime.setHours(9, 0, 0, 0);
  }

  const stamp = formatDateToICS(now);

  plan.tasks.forEach((task) => {
    // Skipped tasks are left out; completed ones are exported and marked in the title.
    if (task.status === 'SKIPPED') return;

    const startTime = new Date(currentTime);
    const endTime = new Date(currentTime.getTime() + task.durationMinutes * 60000);

    const statusPrefix = task.status === 'COMPLETED' ? '[DONE] ' : '';

    const description = [
      task.description || '',
      '',
      `Subject: ${task.subject}`,
      `Topic: ${task.topic}`,
      `Type: ${task.type}`,
    ].join('\n');

    const lines = [
      'BEGIN:VEVENT',
      // Unique per task and day, so the same task exported on two days never collides.
      `UID:${`${task.id}-${dayKey}`.replace(/[^A-Za-z0-9._-]/g, '-')}@smartaspirant.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatDateToICS(startTime)}`,
      `DTEND:${formatDateToICS(endTime)}`,
      `SUMMARY:${escapeIcsText(statusPrefix + task.title)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      'END:VEVENT',
    ];
    events.push(lines.map(foldIcsLine).join('\r\n'));

    // Advance time for next task
    currentTime = endTime;
  });

  return events;
};
const wrapCalendar = (events: string[]): string => {
  const head = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Smart Aspirant//Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  return [...head, ...events, 'END:VCALENDAR'].join('\r\n');
};
export const generateICS = (plan: DayPlan, now: Date = new Date()): string => wrapCalendar(eventsFor(plan, now));
/** One calendar file for several days (the week export). */
export const generateICSForPlans = (plans: readonly DayPlan[], now: Date = new Date()): string =>
  wrapCalendar(plans.flatMap(p => eventsFor(p, now)));

export const downloadICS = (filename: string, content: string) => {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
