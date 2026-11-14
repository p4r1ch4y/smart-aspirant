import VideoLearningView from "@/components/resources/VideoLearningView";

export default function VideosPage() {
    return (
        <div className="max-w-7xl mx-auto px-4 py-8">
            <header className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Video Lectures</h1>
                <p className="text-gray-500 dark:text-gray-400">
                    Your personal video learning library. Import courses and study distraction-free.
                </p>
            </header>
            <VideoLearningView />
        </div>
    );
}
