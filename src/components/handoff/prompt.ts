import type { ExamPack, Paper } from '@/domain/exam/schema';
import type { FlatTopic } from '@/domain/exam/selectors';

export const GEMINI_URL = 'https://gemini.google.com/app';
export const NOTEBOOKLM_URL = 'https://notebooklm.google.com';

const NOT_STATED = 'Not stated';

/** Everything the hand-off needs about one topic, as plain data. */
export interface TopicContext {
    examId: string;
    examName: string;
    examShortName: string;
    paperName: string;
    subjectName: string;
    topicName: string;
    subtopics: string[];
    paper: Paper | null;
    sources: { title: string; url: string }[];
}

export function buildTopicContext(pack: ExamPack, item: FlatTopic): TopicContext {
    const paper =
        pack.stages.find(s => s.id === item.stageId)?.papers.find(p => p.id === item.paperId) ?? null;
    const sources = pack.sources.map(s => ({ title: s.title, url: s.url }));
    if (pack.officialSite && !sources.some(s => s.url === pack.officialSite)) {
        sources.unshift({ title: `${pack.body} official site`, url: pack.officialSite });
    }
    return {
        examId: pack.id,
        examName: pack.name,
        examShortName: pack.shortName,
        paperName: item.paperName,
        subjectName: item.subjectName,
        topicName: item.topic.name,
        subtopics: item.topic.subtopics,
        paper,
        sources,
    };
}

/** Prompt for Gemini Guided Learning. Contains only syllabus facts, never user data. */
export function buildGeminiPrompt(ctx: Pick<TopicContext, 'examName' | 'paperName' | 'topicName' | 'subtopics'>): string {
    const subs = ctx.subtopics.length > 0 ? ` (${ctx.subtopics.join('; ')})` : '';
    return (
        `I am preparing for ${ctx.examName} (${ctx.paperName}). ` +
        `Teach me ${ctx.topicName}${subs} using Guided Learning: ask me what I already know first, ` +
        `explain step by step, then quiz me with 3 exam-style questions.`
    );
}

export interface PaperFact {
    label: string;
    value: string;
}

/** Pattern facts for a paper; null values read "Not stated". */
export function paperFacts(paper: Paper | null): PaperFact[] {
    if (!paper) return [];
    return [
        { label: 'Marks', value: paper.marks === null ? NOT_STATED : String(paper.marks) },
        { label: 'Duration', value: paper.durationMin === null ? NOT_STATED : `${paper.durationMin} minutes` },
        { label: 'Questions', value: paper.questions === null ? NOT_STATED : String(paper.questions) },
        { label: 'Negative marking', value: paper.negativeMarking ?? NOT_STATED },
        { label: 'Qualifying only', value: paper.qualifying ? 'Yes' : 'No' },
    ];
}

/** Markdown source pack to add to NotebookLM. */
export function buildNotebookPack(ctx: TopicContext, dateKey: string): string {
    const lines: string[] = [];
    lines.push(`# ${ctx.topicName}`, '');
    lines.push(`Exam: ${ctx.examName} (${ctx.examShortName})`);
    lines.push(`Paper: ${ctx.paperName}`);
    lines.push(`Subject: ${ctx.subjectName}`, '');
    lines.push('## Syllabus subtopics', '');
    if (ctx.subtopics.length > 0) for (const s of ctx.subtopics) lines.push(`- ${s}`);
    else lines.push('The official notice does not list subtopics for this topic.');
    lines.push('', '## Exam pattern for this paper', '');
    const facts = paperFacts(ctx.paper);
    if (facts.length > 0) for (const f of facts) lines.push(`- ${f.label}: ${f.value}`);
    else lines.push(`- ${NOT_STATED}`);
    lines.push('', '## Official sources', '');
    if (ctx.sources.length > 0) for (const s of ctx.sources) lines.push(`- [${s.title}](${s.url})`);
    else lines.push('- None listed in this exam pack.');
    lines.push('', `Prepared by Smart Aspirant on ${dateKey}. Add this file as a source in NotebookLM, then add your own notes and official material.`, '');
    return lines.join('\n');
}

function slug(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .replace(/-+$/g, '');
}

/** `<exam>-<topic>.md` using safe characters only. */
export function notebookFileName(examId: string, topicName: string): string {
    return `${slug(examId) || 'exam'}-${slug(topicName) || 'topic'}.md`;
}

/** Link to the Focus screen with the topic pre-selected. */
export function focusHref(examId: string, topicId: string): string {
    const q = new URLSearchParams({ exam: examId, topic: topicId });
    return `/tracker?${q.toString()}`;
}
