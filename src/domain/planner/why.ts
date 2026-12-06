import type { TodayCard } from './today';
/** The card the AI note is about: the first review, else the first new topic. Custom tasks are never sent. */
export function leadCard(cards: readonly TodayCard[]): TodayCard | null {
    return cards.find(c => c.kind === 'review') ?? cards.find(c => c.kind === 'new') ?? null;
}
/** A plain, offline explanation of how today's list was made. */
export function whyLocal(cards: readonly TodayCard[], cap: number, energy: 'low' | 'normal', welcomeBack: boolean): string[] {
    if (cards.length === 0) return ['Nothing is planned yet, so there is nothing to explain. Add a task or pick your exam.'];
    const reviews = cards.filter(c => c.kind === 'review').length;
    const fresh = cards.filter(c => c.kind === 'new').length;
    const tasks = cards.filter(c => c.kind === 'task').length;
    const lines: string[] = [];
    if (reviews) lines.push(`${reviews} ${reviews === 1 ? 'topic is' : 'topics are'} due for review. Reviews come first because spaced repetition works best on time.`);
    if (fresh) lines.push('The next topic from your syllabus fills the space after reviews.');
    if (tasks) lines.push(`${tasks} of your own ${tasks === 1 ? 'task is' : 'tasks are'} planned for today.`);
    lines.push(`The list stops near your daily time of ${cap} min.`);
    if (welcomeBack) lines.push('You have been away a few days, so the list is lighter to ease you back in.');
    else if (energy === 'low') lines.push('Lighter day is on, so there are fewer items and less time.');
    return lines;
}
