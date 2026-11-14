'use client';

import React, { useCallback, useMemo } from 'react';
import {
    ReactFlow,
    MiniMap,
    Controls,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    Connection,
    Edge,
    Position,
    Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { useTracker } from '@/context/TrackerContext';

// --- Types ---
type NodeData = {
    label: string;
    status: 'pending' | 'in-progress' | 'completed';
    description?: string;
    onStatusChange?: (id: string, status: string) => void;
};

// --- Utils: Layout ---
const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = 'TB') => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    const nodeWidth = 220;
    const nodeHeight = 80;

    dagreGraph.setGraph({ rankdir: direction });

    nodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    const layoutedNodes = nodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        return {
            ...node,
            targetPosition: direction === 'TB' ? Position.Top : Position.Left,
            sourcePosition: direction === 'TB' ? Position.Bottom : Position.Right,
            position: {
                x: nodeWithPosition.x - nodeWidth / 2,
                y: nodeWithPosition.y - nodeHeight / 2,
            },
        };
    });

    return { nodes: layoutedNodes, edges };
};

// --- Custom Node ---
const RoadmapNode = ({ data }: { data: NodeData }) => {
    const statusColors = {
        pending: 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-500',
        'in-progress': 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-700 dark:text-blue-300',
        completed: 'bg-green-50 dark:bg-green-900/20 border-green-500 text-green-700 dark:text-green-300',
    };

    return (
        <div className={`px-4 py-3 shadow-md rounded-xl border-2 w-[200px] transition-all hover:scale-105 ${statusColors[data.status]}`}>
            <div className="flex items-start justify-between">
                <div className="font-bold text-sm w-full truncate">{data.label}</div>
                {data.status === 'completed' && <span className="material-symbols-outlined text-green-500 text-sm">check_circle</span>}
                {data.status === 'in-progress' && <span className="material-symbols-outlined text-blue-500 text-sm animate-spin">progress_activity</span>}
            </div>
            {data.description && <div className="text-[10px] mt-1 opacity-70 line-clamp-2">{data.description}</div>}

            {/* Status Toggles (Visible on Hover could be better, but keeping simple for now) */}
            <div className="flex gap-1 mt-2 justify-end opacity-0 hover:opacity-100 transition-opacity">
                <button className="w-2 h-2 rounded-full bg-gray-400 hover:scale-150 transition-transform" onClick={() => data.onStatusChange && data.onStatusChange('pending', 'pending')} title="Mark Pending"></button>
                <button className="w-2 h-2 rounded-full bg-blue-500 hover:scale-150 transition-transform" onClick={() => data.onStatusChange && data.onStatusChange('in-progress', 'in-progress')} title="Mark In Progress"></button>
                <button className="w-2 h-2 rounded-full bg-green-500 hover:scale-150 transition-transform" onClick={() => data.onStatusChange && data.onStatusChange('completed', 'completed')} title="Mark Completed"></button>
            </div>
        </div>
    );
};


// --- Initial Data ---
const initialNodes: Node[] = [
    // Root
    { id: 'root', type: 'roadmap', data: { label: 'UPSC CSE Syllabus', status: 'in-progress' }, position: { x: 0, y: 0 } },

    // GS Levels
    { id: 'gs1', type: 'roadmap', data: { label: 'GS Paper 1', status: 'pending', description: 'History, Geography, Society' }, position: { x: 0, y: 0 } },
    { id: 'gs2', type: 'roadmap', data: { label: 'GS Paper 2', status: 'pending', description: 'Polity, Governance, IR' }, position: { x: 0, y: 0 } },
    { id: 'gs3', type: 'roadmap', data: { label: 'GS Paper 3', status: 'pending', description: 'Economy, Environment, SciTech' }, position: { x: 0, y: 0 } },
    { id: 'gs4', type: 'roadmap', data: { label: 'GS Paper 4', status: 'pending', description: 'Ethics, Integrity, Aptitude' }, position: { x: 0, y: 0 } },

    // GS1 Topics
    { id: 'gs1-art', type: 'roadmap', data: { label: 'Art & Culture', status: 'pending' }, position: { x: 0, y: 0 } },
    { id: 'gs1-mod', type: 'roadmap', data: { label: 'Modern History', status: 'pending' }, position: { x: 0, y: 0 } },
    { id: 'gs1-geo', type: 'roadmap', data: { label: 'Geography', status: 'pending' }, position: { x: 0, y: 0 } },

    // GS2 Topics
    { id: 'gs2-polity', type: 'roadmap', data: { label: 'Indian Polity', status: 'pending' }, position: { x: 0, y: 0 } },
    { id: 'gs2-ir', type: 'roadmap', data: { label: 'Intl Relations', status: 'pending' }, position: { x: 0, y: 0 } },

    // GS3 Topics
    { id: 'gs3-eco', type: 'roadmap', data: { label: 'Indian Economy', status: 'pending' }, position: { x: 0, y: 0 } },
    { id: 'gs3-env', type: 'roadmap', data: { label: 'Environment', status: 'pending' }, position: { x: 0, y: 0 } },
];

const initialEdges: Edge[] = [
    { id: 'e1', source: 'root', target: 'gs1', animated: true },
    { id: 'e2', source: 'root', target: 'gs2', animated: true },
    { id: 'e3', source: 'root', target: 'gs3', animated: true },
    { id: 'e4', source: 'root', target: 'gs4', animated: true },

    { id: 'e1-1', source: 'gs1', target: 'gs1-art' },
    { id: 'e1-2', source: 'gs1', target: 'gs1-mod' },
    { id: 'e1-3', source: 'gs1', target: 'gs1-geo' },

    { id: 'e2-1', source: 'gs2', target: 'gs2-polity' },
    { id: 'e2-2', source: 'gs2', target: 'gs2-ir' },

    { id: 'e3-1', source: 'gs3', target: 'gs3-eco' },
    { id: 'e3-2', source: 'gs3', target: 'gs3-env' },
];


export default function RoadmapView() {
    const nodeTypes = useMemo(() => ({ roadmap: RoadmapNode }), []);
    const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);

    const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge(params, eds)),
        [setEdges],
    );

    return (
        <div className="h-[calc(100vh-140px)] w-full bg-surface-light dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-800 shadow-inner overflow-hidden relative">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                fitView
                className="bg-gray-50 dark:bg-gray-900/50"
            >
                <Controls className="bg-white dark:bg-surface-dark border-gray-200 dark:border-gray-700" />
                <MiniMap className="bg-surface-light dark:bg-surface-dark border dark:border-gray-700" maskColor="rgba(0,0,0,0.1)" />
                <Background patternClassName="opacity-5" gap={16} size={1} />
            </ReactFlow>

            <div className="absolute top-4 left-4 z-10 bg-white/80 dark:bg-black/80 backdrop-blur-md p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Syllabus Roadmap</h2>
                <p className="text-xs text-gray-500">Interactive Visualization</p>
                <div className="flex gap-2 mt-3 text-[10px] text-gray-500 font-medium">
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Done</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> In Progress</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-gray-300"></div> Pending</div>
                </div>
            </div>
        </div>
    );
}
