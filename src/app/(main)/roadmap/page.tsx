"use client";

import dynamic from "next/dynamic";

const RoadmapView = dynamic(() => import("@/components/roadmap/RoadmapView"), {
    ssr: false,
    loading: () => <p className="py-8 text-center text-sm text-muted" role="status">Loading roadmap...</p>,
});

export default function RoadmapPage() {
    return (
        <div className="max-w-[1600px] mx-auto px-4 py-8 h-full">
            <RoadmapView />
        </div>
    );
}
