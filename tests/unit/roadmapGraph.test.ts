import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    INITIAL_NODE_BUDGET,
    NODE_HEIGHT,
    NODE_WIDTH,
    buildGraph,
    childNoun,
    computeRollups,
    defaultExpanded,
    layoutGraph,
    rollup,
    rollupText,
    toggleExpanded,
    visibleNodes,
} from '@/components/roadmap/buildGraph';
import {
    LEGIBLE_ZOOM,
    boundsOf,
    centerRect,
    holdAnchor,
    initialViewport,
    isRectInView,
    panViewport,
} from '@/components/roadmap/viewport';
import { ExamPackSchema, type ExamPack } from '@/domain/exam/schema';
import { flattenTopics } from '@/domain/exam/selectors';

const dir = join(process.cwd(), 'src/data/exams/packs');
const packFiles = readdirSync(dir).filter(f => f.endsWith('.json'));
const loadPack = (id: string): ExamPack => ExamPackSchema.parse(JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')));

describe('buildGraph with the UPSC CSE pack', () => {
    const pack = loadPack('upsc-cse');
    const graph = buildGraph(pack);
    const root = graph.byId.get(graph.rootId)!;

    it('is rooted at the exam short name with the stages under it, in pack order', () => {
        expect(root.label).toBe(pack.shortName);
        expect(root.kind).toBe('root');
        expect(root.childIds.map(id => graph.byId.get(id)?.stageId)).toEqual(pack.stages.map(s => s.id));
    });

    it('has one box per stage, paper, subject and topic', () => {
        const papers = pack.stages.flatMap(s => s.papers);
        const subjects = papers.flatMap(p => p.subjects);
        const topics = subjects.flatMap(s => s.topics);
        const count = (kind: string) => graph.nodes.filter(n => n.kind === kind).length;
        expect(count('stage')).toBe(pack.stages.length);
        expect(count('paper')).toBe(papers.length);
        expect(count('subject')).toBe(subjects.length);
        expect(count('topic')).toBe(topics.length);
    });

    it('rolls unique topic ids up to every ancestor', () => {
        const unique = new Set(flattenTopics(pack).map(f => f.topic.id));
        expect(new Set(root.topicIds)).toEqual(unique);
        expect(root.topicIds).toHaveLength(unique.size);
        const stage = graph.byId.get(root.childIds[0])!;
        const stageTopics = new Set(flattenTopics(pack).filter(f => f.stageId === stage.stageId).map(f => f.topic.id));
        expect(new Set(stage.topicIds)).toEqual(stageTopics);
    });

    it('gives every box a unique id and a parent that lists it', () => {
        expect(new Set(graph.nodes.map(n => n.id)).size).toBe(graph.nodes.length);
        for (const n of graph.nodes) {
            if (n.parentId) expect(graph.byId.get(n.parentId)?.childIds).toContain(n.id);
        }
    });

    it('starts at papers and subjects, with topics behind an expandable subject', () => {
        const expanded = defaultExpanded(graph);
        const shown = visibleNodes(graph, expanded);
        expect(shown.length).toBeLessThanOrEqual(INITIAL_NODE_BUDGET);
        expect(shown.some(n => n.kind === 'subject')).toBe(true);
        expect(shown.some(n => n.kind === 'topic')).toBe(false);

        const subject = shown.find(n => n.kind === 'subject' && n.childIds.length > 0)!;
        const opened = visibleNodes(graph, toggleExpanded(expanded, subject.id));
        expect(opened.length).toBe(shown.length + subject.childIds.length);
        expect(visibleNodes(graph, toggleExpanded(toggleExpanded(expanded, subject.id), subject.id))).toHaveLength(shown.length);
    });

    it('lays out without overlapping boxes and with one edge per child', () => {
        const expanded = defaultExpanded(graph);
        const layout = layoutGraph(graph, expanded);
        const shown = visibleNodes(graph, expanded);
        expect(layout.nodes).toHaveLength(shown.length);
        expect(layout.edges).toHaveLength(shown.length - 1);
        for (let i = 0; i < layout.nodes.length; i++) {
            for (let j = i + 1; j < layout.nodes.length; j++) {
                const a = layout.nodes[i];
                const b = layout.nodes[j];
                const overlap =
                    a.x < b.x + NODE_WIDTH && b.x < a.x + NODE_WIDTH && a.y < b.y + NODE_HEIGHT && b.y < a.y + NODE_HEIGHT;
                expect(overlap).toBe(false);
            }
        }
    });

    it('lays out the same input to the same positions (safe to memoise)', () => {
        const expanded = defaultExpanded(graph);
        expect([...layoutGraph(graph, expanded).positions]).toEqual([...layoutGraph(graph, expanded).positions]);
    });
});

describe('rollups', () => {
    const graph = buildGraph(loadPack('upsc-cse'));

    it('reports not started, in progress and done for groups, and null with no topics', () => {
        expect(rollup(['a', 'b'], new Map()).status).toBe('not-started');
        expect(rollup(['a', 'b'], new Map([['a', { status: 'in-progress' as const }]])).status).toBe('in-progress');
        expect(rollup(['a', 'b'], new Map([['a', { status: 'done' as const }]])).status).toBe('in-progress');
        expect(
            rollup(['a', 'b'], new Map([['a', { status: 'done' as const }], ['b', { status: 'done' as const }]])).status,
        ).toBe('done');
        expect(rollup([], new Map()).status).toBeNull();
    });

    it('words the roll-up', () => {
        expect(rollupText({ total: 40, done: 12, inProgress: 3, status: 'in-progress' })).toBe('12 of 40 topics done');
        expect(rollupText({ total: 1, done: 0, inProgress: 0, status: 'not-started' })).toBe('0 of 1 topic done');
        expect(rollupText({ total: 0, done: 0, inProgress: 0, status: null })).toBe('No topics listed');
    });

    it('computes one roll-up per box from the shared progress map', () => {
        const firstTopic = graph.nodes.find(n => n.kind === 'topic')!;
        const rollups = computeRollups(graph, new Map([[firstTopic.topicId!, { status: 'done' as const }]]));
        expect(rollups.get(firstTopic.id)?.status).toBe('done');
        expect(rollups.get(graph.rootId)?.done).toBe(1);
        expect(rollups.size).toBe(graph.nodes.length);
    });

    it('names what an expand button reveals', () => {
        const stage = graph.nodes.find(n => n.kind === 'stage')!;
        expect(childNoun(stage)).toBe('papers');
        expect(childNoun(graph.nodes.find(n => n.kind === 'topic')!)).toBe('');
    });
});

describe.each(packFiles)('roadmap graph for %s', file => {
    const pack = loadPack(file.replace(/\.json$/, ''));
    const graph = buildGraph(pack);

    it('builds a connected tree from the pack alone', () => {
        const reachable = visibleNodes(graph, new Set(graph.nodes.map(n => n.id)));
        expect(reachable).toHaveLength(graph.nodes.length);
        expect(graph.byId.get(graph.rootId)?.label).toBe(pack.shortName);
    });

    it('starts small enough to read and lays out', () => {
        const shown = visibleNodes(graph, defaultExpanded(graph));
        // Papers are always shown, so a pack with many papers may exceed the budget only through them.
        const papers = graph.nodes.filter(n => n.depth <= 2).length;
        expect(shown.length).toBeLessThanOrEqual(Math.max(INITIAL_NODE_BUDGET, papers));
        expect(layoutGraph(graph, defaultExpanded(graph)).nodes).toHaveLength(shown.length);
    });
});

describe('a very large syllabus', () => {
    // 5 subjects x 60 topics = 300 topics in one paper.
    const base = loadPack('upsc-cse');
    const big: ExamPack = {
        ...base,
        stages: [
            {
                id: 'only',
                name: 'Only stage',
                papers: [
                    {
                        ...base.stages[0].papers[0],
                        id: 'p',
                        subjects: Array.from({ length: 5 }, (_, s) => ({
                            id: `s${s}`,
                            name: `Subject ${s}`,
                            topics: Array.from({ length: 60 }, (_, t) => ({
                                id: `t${s}-${t}`,
                                name: `Topic ${s}-${t}`,
                                tags: [],
                                subtopics: [],
                            })),
                        })),
                    },
                ],
            },
        ],
    };
    const graph = buildGraph(big);

    it('starts with the topics folded away and expands one subject at a time', () => {
        const expanded = defaultExpanded(graph);
        expect(visibleNodes(graph, expanded)).toHaveLength(1 + 1 + 1 + 5);
        const subject = graph.nodes.find(n => n.kind === 'subject')!;
        expect(visibleNodes(graph, toggleExpanded(expanded, subject.id))).toHaveLength(8 + 60);
    });

    it('lays out all 300 topics at once in well under a second', () => {
        const all = new Set(graph.nodes.map(n => n.id));
        const started = performance.now();
        const layout = layoutGraph(graph, all);
        expect(performance.now() - started).toBeLessThan(1000);
        expect(layout.nodes).toHaveLength(graph.nodes.length);
        expect(graph.byId.get(graph.rootId)?.topicIds).toHaveLength(300);
    });
});

describe('viewport maths', () => {
    const vp = { x: 100, y: 50, zoom: 2 };

    it('moves the view the way the button points', () => {
        expect(panViewport(vp, 'up', 10)).toEqual({ x: 100, y: 60, zoom: 2 });
        expect(panViewport(vp, 'down', 10)).toEqual({ x: 100, y: 40, zoom: 2 });
        expect(panViewport(vp, 'left', 10)).toEqual({ x: 110, y: 50, zoom: 2 });
        expect(panViewport(vp, 'right', 10)).toEqual({ x: 90, y: 50, zoom: 2 });
    });

    it('knows whether a box is fully on screen', () => {
        const size = { width: 800, height: 600 };
        expect(isRectInView({ x: 0, y: 0, width: 100, height: 50 }, vp, size)).toBe(true);
        expect(isRectInView({ x: 500, y: 0, width: 100, height: 50 }, vp, size)).toBe(false);
        expect(isRectInView({ x: -100, y: 0, width: 100, height: 50 }, vp, size)).toBe(false);
    });

    it('centres a box at the current zoom', () => {
        const centred = centerRect({ x: 100, y: 100, width: 100, height: 100 }, vp, { width: 800, height: 600 });
        expect(centred).toEqual({ zoom: 2, x: 400 - 150 * 2, y: 300 - 150 * 2 });
    });

    it('keeps a box where it was on screen after a re-layout moved it', () => {
        const next = holdAnchor(vp, { x: 10, y: 10 }, { x: 30, y: 5 });
        expect(10 * vp.zoom + vp.x).toBe(30 * next.zoom + next.x);
        expect(10 * vp.zoom + vp.y).toBe(5 * next.zoom + next.y);
    });

    it('starts with the whole tree when it fits at a readable zoom', () => {
        const bounds = boundsOf([
            { x: 0, y: 0, width: 232, height: 96 },
            { x: 300, y: 0, width: 232, height: 96 },
        ]);
        expect(bounds).toEqual({ x: 0, y: 0, width: 532, height: 96 });
        const view = initialViewport(bounds, { x: 0, y: 0, width: 232, height: 96 }, { width: 800, height: 600 });
        expect(view.zoom).toBe(1);
        expect(isRectInView(bounds, view, { width: 800, height: 600 }, 0)).toBe(true);
    });

    it('starts at the root at a readable zoom when the tree is too big to fit', () => {
        const root = { x: 0, y: 1000, width: 232, height: 96 };
        const bounds = { x: 0, y: 0, width: 900, height: 2200 };
        const size = { width: 900, height: 600 };
        const view = initialViewport(bounds, root, size);
        expect(view.zoom).toBe(LEGIBLE_ZOOM);
        expect(isRectInView(root, view, size, 0)).toBe(true);
        expect(root.x * view.zoom + view.x).toBeGreaterThanOrEqual(0);
    });
});
