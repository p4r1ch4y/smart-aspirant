import dagre from 'dagre';
import type { TopicStatus } from '@/db/types';
import type { ExamPack } from '@/domain/exam/schema';
import { stageShortName } from '@/domain/exam/selectors';

// Pure roadmap graph: built from an exam pack, laid out with dagre. No React, no DOM.

export type GraphKind = 'root' | 'stage' | 'paper' | 'subject' | 'topic';

export interface GraphNode {
    id: string;
    parentId: string | null;
    /** 0 root, 1 stage, 2 paper, 3 subject, 4 topic. */
    depth: number;
    kind: GraphKind;
    /** Short text for the box. */
    label: string;
    /** Full name for the status panel. */
    title: string;
    /** Static second line (exam name on the root, subtopics on a topic). */
    description: string | null;
    /** Where this sits, for example "Prelims / Paper I". Empty for the root and stages. */
    path: string;
    stageId: string | null;
    topicId: string | null;
    /** Unique topic ids at or below this node (a topic shared by two papers counts once). */
    topicIds: readonly string[];
    childIds: readonly string[];
}

export interface Graph {
    rootId: string;
    /** Depth-first order, which is also reading and Tab order. */
    nodes: readonly GraphNode[];
    byId: ReadonlyMap<string, GraphNode>;
}

export const NODE_WIDTH = 232;
export const NODE_HEIGHT = 96;
/** Boxes shown at first, before the user expands anything. */
export const INITIAL_NODE_BUDGET = 40;
/** Above this many visible boxes the canvas only renders what is on screen. */
export const LARGE_GRAPH = 80;

export const KIND_LABEL: Record<GraphKind, string> = {
    root: 'Exam',
    stage: 'Stage',
    paper: 'Paper',
    subject: 'Subject',
    topic: 'Topic',
};

/** Plural name of the boxes below a node of this kind. */
const CHILD_NOUN: Record<GraphKind, string> = {
    root: 'stages',
    stage: 'papers',
    paper: 'subjects',
    subject: 'topics',
    topic: '',
};

type MutableNode = { -readonly [K in keyof GraphNode]: GraphNode[K] } & { topicIds: string[]; childIds: string[] };
type Draft = Omit<GraphNode, 'id' | 'topicIds' | 'childIds'>;

export function buildGraph(pack: ExamPack): Graph {
    const nodes: MutableNode[] = [];
    const byId = new Map<string, MutableNode>();

    const add = (base: string, draft: Draft): MutableNode => {
        let id = base;
        for (let n = 2; byId.has(id); n++) id = `${base}~${n}`;
        const node: MutableNode = { ...draft, id, topicIds: draft.topicId ? [draft.topicId] : [], childIds: [] };
        nodes.push(node);
        byId.set(id, node);
        if (draft.parentId) byId.get(draft.parentId)?.childIds.push(id);
        return node;
    };

    const root = add('root', {
        parentId: null, depth: 0, kind: 'root', label: pack.shortName, title: pack.name,
        description: pack.name === pack.shortName ? null : pack.name, path: '', stageId: null, topicId: null,
    });
    for (const stage of pack.stages) {
        const stageLabel = stageShortName(stage);
        const stageNode = add(`s:${stage.id}`, {
            parentId: root.id, depth: 1, kind: 'stage', label: stageLabel, title: stage.name,
            description: null, path: '', stageId: stage.id, topicId: null,
        });
        for (const paper of stage.papers) {
            const paperNode = add(`p:${stage.id}/${paper.id}`, {
                parentId: stageNode.id, depth: 2, kind: 'paper', label: paper.name, title: paper.name,
                description: null, path: stageLabel, stageId: stage.id, topicId: null,
            });
            for (const subject of paper.subjects) {
                const subjectNode = add(`u:${stage.id}/${paper.id}/${subject.id}`, {
                    parentId: paperNode.id, depth: 3, kind: 'subject', label: subject.name, title: subject.name,
                    description: null, path: `${stageLabel} / ${paper.name}`, stageId: stage.id, topicId: null,
                });
                for (const topic of subject.topics) {
                    add(`t:${stage.id}/${paper.id}/${subject.id}/${topic.id}`, {
                        parentId: subjectNode.id, depth: 4, kind: 'topic', label: topic.name, title: topic.name,
                        description: topic.subtopics.length > 0 ? topic.subtopics.join('; ') : null,
                        path: `${stageLabel} / ${paper.name} / ${subject.name}`, stageId: stage.id, topicId: topic.id,
                    });
                }
            }
        }
    }

    // Parents come before children in depth-first order, so walking backwards rolls topic ids up in one pass.
    const sets = new Map<string, Set<string>>(nodes.map(n => [n.id, new Set(n.topicIds)]));
    for (let i = nodes.length - 1; i > 0; i--) {
        const n = nodes[i];
        const parentSet = n.parentId ? sets.get(n.parentId) : undefined;
        const own = sets.get(n.id);
        if (parentSet && own) for (const t of own) parentSet.add(t);
    }
    for (const n of nodes) n.topicIds = [...(sets.get(n.id) ?? [])];

    return { rootId: root.id, nodes, byId };
}

/** Ids of boxes that start expanded: as many levels as fit in `budget` visible boxes, papers at least. */
export function defaultExpanded(graph: Graph, budget = INITIAL_NODE_BUDGET): Set<string> {
    const perDepth: number[] = [];
    for (const n of graph.nodes) perDepth[n.depth] = (perDepth[n.depth] ?? 0) + 1;
    let shown = 0;
    let total = 0;
    for (let d = 0; d < perDepth.length; d++) {
        total += perDepth[d];
        if (total > budget) break;
        shown = d;
    }
    shown = Math.max(shown, 2);
    return new Set(graph.nodes.filter(n => n.depth < shown && n.childIds.length > 0).map(n => n.id));
}

export function toggleExpanded(expanded: ReadonlySet<string>, id: string): Set<string> {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
}

/** Boxes on screen, depth first, skipping everything under a collapsed node. */
export function visibleNodes(graph: Graph, expanded: ReadonlySet<string>): GraphNode[] {
    const out: GraphNode[] = [];
    const walk = (id: string) => {
        const node = graph.byId.get(id);
        if (!node) return;
        out.push(node);
        if (expanded.has(id)) for (const c of node.childIds) walk(c);
    };
    walk(graph.rootId);
    return out;
}

export interface GraphLayout {
    nodes: ReadonlyArray<{ id: string; x: number; y: number }>;
    edges: ReadonlyArray<{ id: string; source: string; target: string }>;
    /** Top-left corner of every laid-out box. */
    positions: ReadonlyMap<string, { x: number; y: number }>;
}

/** Left-to-right tree layout of the visible boxes. Memoise per (graph, expanded). */
export function layoutGraph(graph: Graph, expanded: ReadonlySet<string>): GraphLayout {
    const visible = visibleNodes(graph, expanded);
    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: 'LR', nodesep: 16, ranksep: 72, ranker: 'tight-tree' });
    const edges: Array<{ id: string; source: string; target: string }> = [];
    for (const n of visible) {
        g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
        if (n.parentId) {
            g.setEdge(n.parentId, n.id);
            edges.push({ id: `${n.parentId}->${n.id}`, source: n.parentId, target: n.id });
        }
    }
    dagre.layout(g);
    const nodes = visible.map(n => {
        const p = g.node(n.id);
        return { id: n.id, x: Math.round(p.x - NODE_WIDTH / 2), y: Math.round(p.y - NODE_HEIGHT / 2) };
    });
    return { nodes, edges, positions: new Map(nodes.map(n => [n.id, { x: n.x, y: n.y }])) };
}

export interface Rollup {
    total: number;
    done: number;
    inProgress: number;
    /** Null when there are no topics to track. */
    status: TopicStatus | null;
}

export function rollup(topicIds: readonly string[], progress: ReadonlyMap<string, { status: TopicStatus }>): Rollup {
    let done = 0;
    let inProgress = 0;
    for (const id of topicIds) {
        const status = progress.get(id)?.status;
        if (status === 'done') done++;
        else if (status === 'in-progress') inProgress++;
    }
    const total = topicIds.length;
    const status: TopicStatus | null =
        total === 0 ? null : done === total ? 'done' : done + inProgress > 0 ? 'in-progress' : 'not-started';
    return { total, done, inProgress, status };
}

export function computeRollups(
    graph: Graph,
    progress: ReadonlyMap<string, { status: TopicStatus }>,
): Map<string, Rollup> {
    return new Map(graph.nodes.map(n => [n.id, rollup(n.topicIds, progress)]));
}

/** "12 of 40 topics done", or a plain note when the notice lists no topics. */
export function rollupText(r: Rollup): string {
    return r.total === 0 ? 'No topics listed' : `${r.done} of ${r.total} ${r.total === 1 ? 'topic' : 'topics'} done`;
}

/** Plural name of the boxes under this node ("papers"), or '' when it has none. */
export function childNoun(node: Pick<GraphNode, 'kind' | 'childIds'>): string {
    return node.childIds.length > 0 ? CHILD_NOUN[node.kind] : '';
}
