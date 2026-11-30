import VideoLearningView from "@/components/resources/VideoLearningView";

export default function VideosPage() {
    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <header>
                <h1 className="text-3xl font-extrabold tracking-tight text-text">Video Lectures</h1>
                <p className="mt-1 text-base text-muted">
                    Your personal video learning library. Import courses and study distraction-free.
                </p>
            </header>
            <VideoLearningView />
        </div>
    );
}
