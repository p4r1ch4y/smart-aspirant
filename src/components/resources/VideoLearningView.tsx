'use client';

import React, { useState, useEffect } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { VideoCourse, VideoItem } from '@/types/tracker';



export default function VideoLearningView() {
    // --- State ---
    const { state, updateVideoProgress, deleteVideoCourse, saveVideoNote, addVideoCourse } = useTracker();
    const courses = state.videoCourses || []; // Use global state
    const notes = state.videoNotes || []; // Use global state

    // Local View State
    const [view, setView] = useState<'dashboard' | 'player'>('dashboard');
    const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
    const [sidebarTab, setSidebarTab] = useState<'chapters' | 'notes'>('chapters');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isFocusMode, setIsFocusMode] = useState(false);

    // Modal State
    const [showImportModal, setShowImportModal] = useState(false);

    // Import Modal State
    const [importUrl, setImportUrl] = useState('');
    const [newCourse, setNewCourse] = useState<{
        title: string;
        instructor: string;
        description: string;
        daysLeft: number;
        thumbnail: string;
    }>({
        title: '',
        instructor: '',
        description: '',
        daysLeft: 7,
        thumbnail: 'bg-zinc-800'
    });
    const [newVideos, setNewVideos] = useState<VideoItem[]>([]);
    const [newVideoInput, setNewVideoInput] = useState({ title: '', videoId: '', duration: '' });

    // --- Derived Data ---
    const activeCourse = activeCourseId ? courses.find(c => c.id === activeCourseId) : null;
    const activeVideo = activeCourse && activeVideoId ? activeCourse.videos.find((v: any) => v.id === activeVideoId) : activeCourse?.videos[0];
    const activeNote = notes.find(n => n.videoId === activeVideo?.id)?.content || '';

    // --- Handlers ---
    const handleCourseSelect = (courseId: string) => {
        setActiveCourseId(courseId);
        const course = courses.find(c => c.id === courseId);
        if (course) {
            const firstIncomplete = course.videos.find((v: any) => !v.completed);
            setActiveVideoId(firstIncomplete ? firstIncomplete.id : course.videos[0].id);
        }
        setView('player');
    };

    const handleVideoSelect = (videoId: string) => {
        setActiveVideoId(videoId);
    };

    const toggleCompletion = (courseId: string, videoId: string) => {
        updateVideoProgress(courseId, videoId);
    };

    const handleNoteChange = (content: string) => {
        if (!activeVideo) return;
        saveVideoNote(activeVideo.id, content);
    };

    // --- Smart Import Logic ---
    const parseYouTubeUrl = (url: string) => {
        try {
            const urlObj = new URL(url);
            const v = urlObj.searchParams.get('v');
            const list = urlObj.searchParams.get('list');
            return { v, list, host: urlObj.hostname };
        } catch (e) {
            return { v: null, list: null, host: null };
        }
    };

    const handleSmartImport = () => {
        const { v, list } = parseYouTubeUrl(importUrl);

        if (list) {
            const courseId = Date.now().toString();
            const playlistCourse: VideoCourse = {
                id: courseId,
                title: newCourse.title || 'Imported Playlist',
                instructor: newCourse.instructor || 'YouTube Playlist',
                description: newCourse.description || 'Imported via Smart Link',
                progress: 0,
                totalLessons: 1,
                thumbnail: 'bg-red-900',
                daysLeft: newCourse.daysLeft,
                isPlaylist: true,
                videos: [
                    {
                        id: `v-${courseId}`,
                        title: 'Full Playlist',
                        duration: 'Playlist',
                        videoId: v || '',
                        playlistId: list,
                        completed: false
                    }
                ]
            };
            addVideoCourse(playlistCourse);
            setShowImportModal(false);
            resetForm();
        } else if (v) {
            setNewVideoInput({ ...newVideoInput, videoId: v });
        } else if (importUrl.length === 11) {
            setNewVideoInput({ ...newVideoInput, videoId: importUrl });
        }
        setImportUrl('');
    };

    const resetForm = () => {
        setNewCourse({ title: '', instructor: '', description: '', daysLeft: 7, thumbnail: 'bg-zinc-800' });
        setNewVideos([]);
        setImportUrl('');
    };

    const handleAddVideoToNewCourse = () => {
        if (!newVideoInput.title || !newVideoInput.videoId) return;
        setNewVideos([...newVideos, {
            id: Date.now().toString(),
            title: newVideoInput.title,
            videoId: newVideoInput.videoId,
            duration: newVideoInput.duration || '00:00',
            completed: false
        }]);
        setNewVideoInput({ title: '', videoId: '', duration: '' });
    };

    const handleCreateCourse = () => {
        if (!newCourse.title || newVideos.length === 0) return;

        const course: VideoCourse = {
            id: Date.now().toString(),
            title: newCourse.title,
            instructor: newCourse.instructor || 'Self Paced',
            description: newCourse.description,
            progress: 0,
            totalLessons: newVideos.length,
            thumbnail: newCourse.thumbnail,
            videos: newVideos,
            daysLeft: newCourse.daysLeft,
            isPlaylist: false
        };

        addVideoCourse(course);
        setShowImportModal(false);
        resetForm();
    };

    const handleDeleteCourse = (e: React.MouseEvent, courseId: string) => {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this course?')) {
            deleteVideoCourse(courseId);
            if (activeCourseId === courseId) {
                setView('dashboard');
                setActiveCourseId(null);
            }
        }
    };

    const getEmbedUrl = (video: VideoItem) => {
        if (video.playlistId) {
            return `https://www.youtube.com/embed?listType=playlist&list=${video.playlistId}`;
        }
        return `https://www.youtube.com/embed/${video.videoId}?rel=0`;
    };

    // --- Views ---

    if (view === 'dashboard') {
        const currentCommitment = courses[0];

        return (
            <div className="space-y-8 animate-in fade-in duration-300 relative pb-20">
                {/* Current Commitment Card */}
                {currentCommitment ? (
                    <section>
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Current Commitment</h3>
                        <div className="group relative bg-black rounded-2xl p-8 border border-gray-800 hover:border-gray-700 transition-all cursor-pointer overflow-hidden" onClick={() => handleCourseSelect(currentCommitment.id)}>
                            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

                            <div className="relative z-10">
                                <h2 className="text-3xl font-bold text-white mb-2">{currentCommitment.title}</h2>
                                {currentCommitment.isPlaylist ? (
                                    <p className="text-gray-400 text-sm mb-6 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-sm">playlist_play</span>
                                        Playlist Course
                                    </p>
                                ) : (
                                    <p className="text-gray-400 text-sm mb-6">{currentCommitment.totalLessons - Math.round((currentCommitment.progress / 100) * currentCommitment.totalLessons)} Lessons Remaining</p>
                                )}

                                <div className="w-full bg-gray-800 h-1.5 rounded-full mb-6 overflow-hidden">
                                    <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: `${currentCommitment.progress}%` }}></div>
                                </div>

                                <div className="flex items-center justify-between mt-8 border-t border-gray-800 pt-6">
                                    <div>
                                        <span className="text-xs text-gray-500 uppercase font-medium">Up Next</span>
                                        <div className="text-white font-medium mt-1">
                                            {currentCommitment.videos.find(v => !v.completed)?.title || 'Course Completed'}
                                        </div>
                                    </div>
                                    <button className="bg-white text-black px-4 py-2 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors flex items-center gap-2">
                                        RESUME <span className="material-symbols-outlined text-sm">play_arrow</span>
                                    </button>
                                </div>
                            </div>

                            {currentCommitment.daysLeft !== undefined && (
                                <div className="absolute top-4 right-4 bg-gray-900 border border-gray-700 text-gray-300 text-[10px] font-bold px-2 py-1 rounded">
                                    {currentCommitment.daysLeft}d left
                                </div>
                            )}
                        </div>
                    </section>
                ) : (
                    <div className="text-center py-24 bg-surface-light dark:bg-surface-dark rounded-xl border border-dashed border-gray-300 dark:border-gray-700 flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                            <span className="material-symbols-outlined text-3xl text-primary">video_library</span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Build Your Video Library</h3>
                        <p className="text-gray-500 text-sm mb-6 max-w-md mx-auto">
                            Import YouTube playlists or courses to track your progress and take notes distraction-free.
                        </p>
                        <button onClick={() => setShowImportModal(true)} className="bg-primary hover:bg-primary-dark text-white px-6 py-3 rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
                            <span className="material-symbols-outlined">add</span>
                            Import First Course
                        </button>
                    </div>
                )}

                {/* Library Grid */}
                {courses.length > 0 && (
                    <section>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Your Library</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {courses.map(course => (
                                <div key={course.id} onClick={() => handleCourseSelect(course.id)} className="bg-surface-light dark:bg-surface-dark border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden hover:border-primary/50 transition-all cursor-pointer group relative shadow-sm hover:shadow-md">
                                    <button
                                        onClick={(e) => handleDeleteCourse(e, course.id)}
                                        className="absolute top-2 right-2 z-20 p-1.5 bg-black/50 hover:bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                        title="Delete Course"
                                    >
                                        <span className="material-symbols-outlined text-sm block">delete</span>
                                    </button>
                                    <div className={`h-32 ${course.thumbnail} relative flex items-center justify-center`}>
                                        <span className="material-symbols-outlined text-4xl text-white/50 group-hover:scale-110 transition-transform">play_circle</span>
                                    </div>
                                    <div className="p-4">
                                        <h4 className="font-bold text-gray-900 dark:text-white mb-1 line-clamp-1">{course.title}</h4>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">{course.instructor}</p>
                                        <div className="flex items-center gap-2 text-xs text-gray-400">
                                            <span className="w-full bg-gray-200 dark:bg-gray-700 h-1 rounded-full overflow-hidden">
                                                <div className="bg-primary h-full rounded-full" style={{ width: `${course.progress}%` }}></div>
                                            </span>
                                            <span>{course.progress}%</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            <div
                                onClick={() => setShowImportModal(true)}
                                className="border border-dashed border-gray-300 dark:border-gray-700 rounded-xl flex flex-col items-center justify-center p-6 text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer gap-2 min-h-[200px]"
                            >
                                <span className="material-symbols-outlined text-3xl">add_circle</span>
                                <span className="text-sm font-medium">Import Course</span>
                            </div>
                        </div>
                    </section>
                )}

                {/* Import Modal */}
                {showImportModal && (
                    <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
                        <div className="bg-surface-light dark:bg-surface-dark rounded-xl max-w-2xl w-full p-6 shadow-2xl animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Import New Course</h2>
                                <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-white"><span className="material-symbols-outlined">close</span></button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
                                {/* Smart Link Import */}
                                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                                    <h3 className="text-sm font-bold text-primary mb-2 flex items-center gap-2">
                                        <span className="material-symbols-outlined">auto_awesome</span>
                                        Smart Import
                                    </h3>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            className="flex-1 bg-white dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                            placeholder="Paste YouTube Video or Playlist URL here..."
                                            value={importUrl}
                                            onChange={e => setImportUrl(e.target.value)}
                                        />
                                        <button
                                            onClick={handleSmartImport}
                                            className="bg-primary text-white font-bold px-4 py-2 rounded-lg text-sm hover:bg-primary-dark transition-colors"
                                            disabled={!importUrl}
                                        >
                                            Auto-Fill
                                        </button>
                                    </div>
                                    <p className="text-[10px] text-gray-500 mt-2">
                                        Paste a playlist URL to import the entire playlist as a course. Paste a video URL to auto-fill the video ID below.
                                    </p>
                                </div>

                                {/* Course Details */}
                                <div className="space-y-4">
                                    <h3 className="text-sm font-bold text-gray-500 uppercase">Course Details</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="col-span-2">
                                            <label className="text-xs text-gray-500 mb-1 block">Course Title</label>
                                            <input
                                                type="text"
                                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                placeholder="e.g. Master React in 7 Days"
                                                value={newCourse.title}
                                                onChange={e => setNewCourse({ ...newCourse, title: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-500 mb-1 block">Instructor/Channel</label>
                                            <input
                                                type="text"
                                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                placeholder="e.g. Code with Mosh"
                                                value={newCourse.instructor}
                                                onChange={e => setNewCourse({ ...newCourse, instructor: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-500 mb-1 block">Target Days to Finish</label>
                                            <input
                                                type="number"
                                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                                placeholder="e.g. 7"
                                                value={newCourse.daysLeft}
                                                onChange={e => setNewCourse({ ...newCourse, daysLeft: parseInt(e.target.value) || 0 })}
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <label className="text-xs text-gray-500 mb-1 block">Description</label>
                                            <textarea
                                                className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                                                rows={2}
                                                placeholder="Short description..."
                                                value={newCourse.description}
                                                onChange={e => setNewCourse({ ...newCourse, description: e.target.value })}
                                            ></textarea>
                                        </div>
                                    </div>
                                </div>

                                {/* Add Videos */}
                                <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                                    <h3 className="text-sm font-bold text-gray-500 uppercase">Add Videos</h3>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            className="flex-1 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                            placeholder="Video Title"
                                            value={newVideoInput.title}
                                            onChange={e => setNewVideoInput({ ...newVideoInput, title: e.target.value })}
                                        />
                                        <input
                                            type="text"
                                            className="w-32 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                            placeholder="YouTube ID"
                                            value={newVideoInput.videoId}
                                            onChange={e => setNewVideoInput({ ...newVideoInput, videoId: e.target.value })}
                                        />
                                        <button onClick={handleAddVideoToNewCourse} className="bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white p-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors">
                                            <span className="material-symbols-outlined">add</span>
                                        </button>
                                    </div>

                                    {/* Video List Preview */}
                                    <div className="bg-gray-50 dark:bg-black/20 rounded-lg p-2 max-h-40 overflow-y-auto space-y-2">
                                        {newVideos.length > 0 ? newVideos.map((video, idx) => (
                                            <div key={video.id} className="flex items-center justify-between p-2 rounded bg-white dark:bg-white/5 text-xs">
                                                <span className="flex-1 truncate mr-2">{idx + 1}. {video.title}</span>
                                                <span className="text-gray-500 font-mono">{video.videoId}</span>
                                                <button onClick={() => setNewVideos(newVideos.filter(v => v.id !== video.id))} className="ml-2 text-red-500 hover:text-red-600">
                                                    <span className="material-symbols-outlined text-sm">close</span>
                                                </button>
                                            </div>
                                        )) : (
                                            <p className="text-center text-gray-500 text-xs py-4">No videos added yet.</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 mt-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3">
                                <button onClick={() => setShowImportModal(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">Cancel</button>
                                <button
                                    onClick={handleCreateCourse}
                                    className={`px-6 py-2 rounded-lg text-sm font-bold text-white transition-colors ${newCourse.title && newVideos.length > 0 ? 'bg-primary hover:bg-primary-dark' : 'bg-gray-400 cursor-not-allowed'}`}
                                    disabled={!newCourse.title || newVideos.length === 0}
                                >
                                    Create Course
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- Player View ---
    if (!activeCourse) return null;

    return (
        <div
            className={`flex flex-col animate-in fade-in zoom-in-95 duration-200 ${isFocusMode
                ? 'fixed inset-0 z-[100] bg-surface-light dark:bg-surface-dark p-4'
                : 'h-[calc(100vh-140px)]'
                }`}
        >
            {/* Minimal Header */}
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <button onClick={() => setView('dashboard')} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
                    <span className="material-symbols-outlined text-lg">arrow_back</span>
                    Back to Library
                </button>
                <h2 className="text-sm font-bold text-gray-900 dark:text-white line-clamp-1 max-w-md hidden md:block">{activeCourse.title}</h2>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsFocusMode(!isFocusMode)}
                        className={`p-2 rounded-lg transition-colors ${isFocusMode ? 'bg-primary/20 text-primary' : 'text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        title={isFocusMode ? "Exit Focus Mode" : "Enter Focus Mode"}
                    >
                        <span className="material-symbols-outlined">{isFocusMode ? 'fullscreen_exit' : 'fullscreen'}</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 flex gap-6 overflow-hidden">
                {/* Main Video Area */}
                <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'w-2/3' : 'w-full'}`}>
                    <div className="flex-1 bg-black rounded-xl overflow-hidden shadow-2xl relative group">
                        <iframe
                            className="w-full h-full"
                            src={getEmbedUrl(activeVideo!)}
                            title={activeVideo?.title || 'Video'}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        ></iframe>
                    </div>
                    {activeVideo && (
                        <div className="mt-4 flex items-center justify-between">
                            <div>
                                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{activeVideo.title}</h1>
                                {activeVideo.playlistId ? (
                                    <p className="text-sm text-gray-500 flex items-center gap-1">
                                        <span className="material-symbols-outlined text-sm">playlist_play</span>
                                        Playlist Content Managed by YouTube
                                    </p>
                                ) : (
                                    <p className="text-sm text-gray-500">{activeCourse.instructor} • Lesson {activeCourse.videos.indexOf(activeVideo) + 1} of {activeCourse.totalLessons}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-4">
                                <button
                                    onClick={() => toggleCompletion(activeCourseId!, activeVideoId!)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeVideo.completed
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                        : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-lg">{activeVideo.completed ? 'check_circle' : 'circle'}</span>
                                    {activeVideo.completed ? 'Completed' : 'Mark Complete'}
                                </button>
                                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors" title="Toggle Sidebar">
                                    <span className="material-symbols-outlined">{sidebarOpen ? 'last_page' : 'first_page'}</span>
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className={`flex-shrink-0 bg-surface-light dark:bg-surface-dark border-l border-gray-200 dark:border-gray-800 transition-all duration-300 flex flex-col ${sidebarOpen ? 'w-80' : 'w-0 opacity-0 overflow-hidden border-0'}`}>
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 dark:border-gray-800">
                        <button
                            onClick={() => setSidebarTab('chapters')}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center transition-colors ${sidebarTab === 'chapters' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                        >
                            Chapters
                        </button>
                        <button
                            onClick={() => setSidebarTab('notes')}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center transition-colors ${sidebarTab === 'notes' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                        >
                            My Notes
                        </button>
                    </div>

                    {/* Sidebar Content */}
                    <div className="flex-1 overflow-y-auto">
                        {sidebarTab === 'chapters' && (
                            <div className="divide-y divide-gray-100 dark:divide-gray-800">
                                {activeCourse.videos.map((video, idx) => (
                                    <div
                                        key={video.id}
                                        onClick={() => handleVideoSelect(video.id)}
                                        className={`p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group ${activeVideoId === video.id ? 'bg-primary/5 border-l-2 border-primary' : 'border-l-2 border-transparent'}`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5">
                                                {video.completed ? (
                                                    <span className="material-symbols-outlined text-green-500 text-sm">check_circle</span>
                                                ) : activeVideoId === video.id ? (
                                                    <span className="material-symbols-outlined text-primary text-sm animate-pulse">play_circle</span>
                                                ) : (
                                                    <span className="text-gray-400 text-xs font-mono">{String(idx + 1).padStart(2, '0')}</span>
                                                )}
                                            </div>
                                            <div>
                                                <h4 className={`text-sm font-medium mb-1 ${activeVideoId === video.id ? 'text-primary' : 'text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white'}`}>
                                                    {video.title}
                                                </h4>
                                                <span className="text-[10px] text-gray-500">{video.duration}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {sidebarTab === 'notes' && (
                            <div className="p-4 h-full flex flex-col">
                                <div className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                                    <span className="material-symbols-outlined text-sm">edit_note</span>
                                    Notes for current video
                                </div>
                                <textarea
                                    className="flex-1 w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none leading-relaxed"
                                    placeholder="Type your notes here... (e.g., specific timestamp #10:23)"
                                    value={activeNote}
                                    onChange={(e) => handleNoteChange(e.target.value)}
                                ></textarea>
                                <button className="mt-3 w-full py-2 bg-gray-900 dark:bg-white/10 text-white rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-black dark:hover:bg-white/20 transition-colors">
                                    Download Notes
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
