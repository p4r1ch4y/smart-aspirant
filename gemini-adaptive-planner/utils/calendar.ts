
import { DayPlan } from '../types';

const formatDateToICS = (date: Date) => {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
};

export const generateICS = (plan: DayPlan): string => {
  const events: string[] = [];
  
  // Start scheduling from the next hour or 9am if the plan is for today/future
  let currentTime = new Date();
  if (currentTime.getMinutes() > 0) {
      currentTime.setHours(currentTime.getHours() + 1, 0, 0, 0);
  }

  // If plan date is not today (e.g. looking at history or future), start at 9 AM of that date
  const planDate = new Date(plan.date);
  const today = new Date();
  if (planDate.getDate() !== today.getDate() || planDate.getMonth() !== today.getMonth()) {
      currentTime = new Date(plan.date);
      currentTime.setHours(9, 0, 0, 0);
  }

  plan.tasks.forEach((task) => {
    // Skip completed or skipped tasks if we are exporting for planning purposes
    // However, some users might want to export history. 
    // For now, let's export everything but mark completed as such in description.
    
    if (task.status === 'SKIPPED') return;

    const startTime = new Date(currentTime);
    const endTime = new Date(currentTime.getTime() + task.durationMinutes * 60000);

    const statusPrefix = task.status === 'COMPLETED' ? '[DONE] ' : '';

    events.push(`BEGIN:VEVENT
UID:${task.id}@adaptiveplanner.app
DTSTAMP:${formatDateToICS(new Date())}
DTSTART:${formatDateToICS(startTime)}
DTEND:${formatDateToICS(endTime)}
SUMMARY:${statusPrefix}${task.title}
DESCRIPTION:${task.description || ''} \\n\\nSubject: ${task.subject}\\nTopic: ${task.topic}\\nType: ${task.type}
END:VEVENT`);

    // Advance time for next task
    currentTime = endTime;
  });

  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Gemini Adaptive Planner//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
${events.join('\n')}
END:VCALENDAR`;
};

export const downloadICS = (filename: string, content: string) => {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
