/** The main action of each feature page, from local data. Pure, so every case is unit tested. */
import type { PageAction } from './pageAction';

export const PLAY_TALK_ACTION = 'playTalk';
export const ADD_LINK_ACTION = 'addLink';

export interface CourseLike {
    id: string;
    title: string;
    videos: ReadonlyArray<{ id: string; title: string; completed: boolean }>;
}

export interface TalkLike {
    id: string;
    title: string;
    speaker: string;
    minutes: number;
}

/** Video courses the user added that still have an unfinished video, most recently added first. */
export function courseToResume(courses: readonly CourseLike[]): { course: CourseLike; next: CourseLike['videos'][number] } | null {
    for (const course of [...courses].reverse()) {
        const next = course.videos.find((v) => !v.completed);
        if (next) return { course, next };
    }
    return null;
}

export function videosAction(courses: readonly CourseLike[], nextTalk: TalkLike | null): PageAction {
    const resume = courseToResume(courses);
    if (resume) {
        const done = resume.course.videos.filter((v) => v.completed).length;
        return {
            eyebrow: 'Continue watching',
            title: resume.course.title,
            subtitle: `Next: ${resume.next.title}`,
            meta: `${done} of ${resume.course.videos.length} done`,
            icon: 'video_library',
            button: 'Resume',
            action: { name: 'navigate', context: { href: `/videos?tab=library&course=${encodeURIComponent(resume.course.id)}` } },
        };
    }
    if (nextTalk) {
        return {
            eyebrow: 'Recommended talk',
            title: nextTalk.title,
            subtitle: nextTalk.speaker,
            meta: `${nextTalk.minutes} min`,
            icon: 'smart_display',
            button: 'Watch now',
            action: { name: PLAY_TALK_ACTION, context: { id: nextTalk.id } },
        };
    }
    return {
        eyebrow: 'Your courses',
        title: 'Add a course or playlist',
        subtitle: 'Paste a YouTube link and track your progress',
        icon: 'video_library',
        button: 'Add course',
        action: { name: 'navigate', context: { href: '/videos?tab=library&add=1' } },
    };
}

export function savedAction(): PageAction {
    return {
        eyebrow: 'Saved',
        title: 'Save a link for later',
        subtitle: 'A lecture, article or PDF you want back in one tap',
        icon: 'bookmark_add',
        button: 'Add a link',
        action: { name: ADD_LINK_ACTION, context: {} },
    };
}

export function techniquesAction(): PageAction {
    return {
        eyebrow: 'Try one now',
        title: 'Pomodoro: 25 minutes on one topic',
        subtitle: 'Then a 5 minute break. Repeat up to four times.',
        meta: '25 min',
        icon: 'timer',
        button: 'Start 25 min',
        action: { name: 'startFocus', context: { preset: '25' } },
    };
}

export interface RoadmapSuggestion {
    kind: 'review' | 'continue';
    examId: string;
    topicId: string;
    topicName: string;
    subjectName: string;
    examShortName: string;
}

export function roadmapAction(s: RoadmapSuggestion | null): PageAction {
    if (s) {
        return {
            eyebrow: s.kind === 'review' ? 'Next on your map: review due' : 'Next on your map',
            title: s.topicName,
            subtitle: `${s.examShortName} - ${s.subjectName}`,
            icon: s.kind === 'review' ? 'event_repeat' : 'flag',
            button: 'Focus on this',
            placement: 'inline',
            action: {
                name: 'startFocus',
                context: { examId: s.examId, topicId: s.topicId, ...(s.kind === 'review' ? { preset: '25' } : {}) },
            },
        };
    }
    return {
        eyebrow: 'Your roadmap',
        title: 'Pick a topic to start',
        subtitle: 'Mark topics in the syllabus and the map shows your path',
        icon: 'map',
        button: 'Open syllabus',
        placement: 'inline',
        action: { name: 'navigate', context: { href: '/syllabus' } },
    };
}
