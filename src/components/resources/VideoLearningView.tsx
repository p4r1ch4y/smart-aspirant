'use client';

import React, { useState } from 'react';
import { useTracker } from '@/context/TrackerContext';
import { Badge, Field, INPUT_CLASS } from '@/components/exams/ui';
import { Button, Card, FOCUS_RING, Icon, IconButton, ProgressBar, Segmented, Sheet, cx } from '@/design-kit/ui';
import { VideoCourse, VideoItem } from '@/types/tracker';

const THUMBNAIL = 'bg-surface-2';

const SIDEBAR_TABS = [
    { value: 'chapters', label: 'Chapters' },
    { value: 'notes', label: 'My Notes' },
] as const;

const TEXTAREA_CLASS = `${INPUT_CLASS} resize-none py-2`;

const parseYouTubeUrl = (url: string) => {
    try {
        const urlObj = new URL(url.trim());
        const host = urlObj.hostname.replace(/^www\./, '');
        let v = urlObj.searchParams.get('v');
        const list = urlObj.searchParams.get('list');
        if (!v && host === 'youtu.be') {
            v = urlObj.pathname.split('/').filter(Boolean)[0] ?? null;
        }
        if (!v && (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com')) {
            const parts = urlObj.pathname.split('/').filter(Boolean);
            if (parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') {
                v = parts[1] ?? null;
            }
        }
        return { v, list, host: urlObj.hostname };
    } catch {
        return { v: null, list: null, host: null };
    }
};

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
    const [courseToDelete, setCourseToDelete] = useState<VideoCourse | null>(null);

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
        thumbnail: THUMBNAIL
    });
    const [newVideos, setNewVideos] = useState<VideoItem[]>([]);
    const [newVideoInput, setNewVideoInput] = useState({ title: '', videoId: '', duration: '' });

    // --- Derived Data ---
    const activeCourse = activeCourseId ? courses.find(c => c.id === activeCourseId) : null;
    const activeVideo = activeCourse && activeVideoId ? activeCourse.videos.find((v) => v.id === activeVideoId) : activeCourse?.videos[0];
    const activeNote = notes.find(n => n.videoId === activeVideo?.id)?.content || '';

    // --- Handlers ---
    const handleCourseSelect = (courseId: string) => {
        setActiveCourseId(courseId);
        const course = courses.find(c => c.id === courseId);
        if (course && course.videos.length > 0) {
            const firstIncomplete = course.videos.find((v) => !v.completed);
            setActiveVideoId(firstIncomplete ? firstIncomplete.id : course.videos[0].id);
        } else {
            setActiveVideoId(null);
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
    const resetForm = () => {
        setNewCourse({ title: '', instructor: '', description: '', daysLeft: 7, thumbnail: THUMBNAIL });
        setNewVideos([]);
        setImportUrl('');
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
                thumbnail: THUMBNAIL,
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

    const handleConfirmDelete = () => {
        if (!courseToDelete) return;
        deleteVideoCourse(courseToDelete.id);
        if (activeCourseId === courseToDelete.id) {
            setView('dashboard');
            setActiveCourseId(null);
        }
        setCourseToDelete(null);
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
            <div className="space-y-8">
                {/* Current Commitment Card */}
                {currentCommitment ? (
                    <section aria-labelledby="commitment-heading">
                        <h2 id="commitment-heading" className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">Current Commitment</h2>
                        <Card className="space-y-4 sm:p-6">
                            <div className="flex items-start justify-between gap-3">
                                <h3 className="min-w-0 break-words text-2xl font-bold text-text">{currentCommitment.title}</h3>
                                {currentCommitment.daysLeft !== undefined && (
                                    <span className="shrink-0"><Badge>{currentCommitment.daysLeft}d left</Badge></span>
                                )}
                            </div>
                            {currentCommitment.isPlaylist ? (
                                <p className="flex items-center gap-2 text-sm text-muted">
                                    <Icon name="playlist_play" className="text-xl" />
                                    Playlist Course
                                </p>
                            ) : (
                                <p className="text-sm text-muted">{currentCommitment.totalLessons - Math.round((currentCommitment.progress / 100) * currentCommitment.totalLessons)} Lessons Remaining</p>
                            )}

                            <ProgressBar value={currentCommitment.progress} label={`${currentCommitment.title} progress`} />

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                <div className="min-w-0">
                                    <p className="text-xs font-medium uppercase text-muted">Up Next</p>
                                    <p className="mt-1 break-words text-base font-medium text-text">
                                        {currentCommitment.videos.find(v => !v.completed)?.title || 'Course Completed'}
                                    </p>
                                </div>
                                <Button icon="play_arrow" onClick={() => handleCourseSelect(currentCommitment.id)}>
                                    Resume
                                </Button>
                            </div>
                        </Card>
                    </section>
                ) : (
                    <Card className="border-dashed">
                        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Icon name="video_library" className="text-3xl" />
                            </span>
                            <h2 className="text-xl font-bold text-text">Build Your Video Library</h2>
                            <p className="max-w-md text-base text-muted">
                                Import YouTube playlists or courses to track your progress and take notes distraction-free.
                            </p>
                            <Button icon="add" onClick={() => setShowImportModal(true)}>Import First Course</Button>
                        </div>
                    </Card>
                )}

                {/* Library Grid */}
                {courses.length > 0 && (
                    <section aria-labelledby="library-heading">
                        <h2 id="library-heading" className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">Your Library</h2>
                        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {courses.map(course => (
                                <li key={course.id} className="relative">
                                    <button
                                        type="button"
                                        onClick={() => handleCourseSelect(course.id)}
                                        className={cx(
                                            'block w-full overflow-hidden rounded-card border border-border bg-surface text-left transition-colors hover:bg-surface-2',
                                            FOCUS_RING,
                                        )}
                                    >
                                        <span className={cx('flex h-32 items-center justify-center', THUMBNAIL)}>
                                            <Icon name="play_circle" className="text-5xl! text-primary" />
                                        </span>
                                        <span className="block p-4">
                                            <span className="mb-1 block truncate text-base font-bold text-text">{course.title}</span>
                                            <span className="mb-3 block text-sm text-muted">{course.instructor}</span>
                                            <span className="flex items-center gap-2 text-sm text-muted">
                                                <span aria-hidden="true" className="block h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                                                    <span className="block h-full rounded-full bg-primary" style={{ width: `${course.progress}%` }}></span>
                                                </span>
                                                <span>{course.progress}%</span>
                                            </span>
                                        </span>
                                    </button>
                                    <IconButton
                                        icon="delete"
                                        variant="secondary"
                                        aria-label={`Delete course ${course.title}`}
                                        onClick={() => setCourseToDelete(course)}
                                        className="absolute right-2 top-2"
                                    />
                                </li>
                            ))}
                            <li>
                                <button
                                    type="button"
                                    onClick={() => setShowImportModal(true)}
                                    className={cx(
                                        'flex min-h-[200px] w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border p-6 text-muted transition-colors hover:bg-surface-2 hover:text-text',
                                        FOCUS_RING,
                                    )}
                                >
                                    <Icon name="add_circle" className="text-3xl" />
                                    <span className="text-base font-medium">Import Course</span>
                                </button>
                            </li>
                        </ul>
                    </section>
                )}

                {/* Import Modal */}
                <Sheet open={showImportModal} onClose={() => setShowImportModal(false)} title="Import New Course">
                    <div className="space-y-6">
                        {/* Smart Link Import */}
                        <div className="space-y-3 rounded-control border border-primary/20 bg-primary/5 p-4">
                            <h3 className="flex items-center gap-2 text-base font-bold text-primary">
                                <Icon name="auto_awesome" className="text-xl" />
                                Smart Import
                            </h3>
                            <div className="flex items-end gap-2">
                                <div className="min-w-0 flex-1">
                                    <Field label="YouTube link" htmlFor="import-url">
                                        <input
                                            id="import-url"
                                            type="text"
                                            inputMode="url"
                                            autoCapitalize="none"
                                            autoComplete="off"
                                            className={INPUT_CLASS}
                                            placeholder="Paste YouTube Video or Playlist URL here..."
                                            value={importUrl}
                                            onChange={e => setImportUrl(e.target.value)}
                                        />
                                    </Field>
                                </div>
                                <Button onClick={handleSmartImport} disabled={!importUrl}>
                                    Auto-Fill
                                </Button>
                            </div>
                            <p className="text-sm text-muted">
                                Paste a playlist URL to import the entire playlist as a course. Paste a video URL to auto-fill the video ID below.
                            </p>
                        </div>

                        {/* Course Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Course Details</h3>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                    <Field label="Course Title" htmlFor="course-title">
                                        <input
                                            id="course-title"
                                            type="text"
                                            className={INPUT_CLASS}
                                            placeholder="e.g. Master React in 7 Days"
                                            value={newCourse.title}
                                            onChange={e => setNewCourse({ ...newCourse, title: e.target.value })}
                                        />
                                    </Field>
                                </div>
                                <Field label="Instructor/Channel" htmlFor="course-instructor">
                                    <input
                                        id="course-instructor"
                                        type="text"
                                        className={INPUT_CLASS}
                                        placeholder="e.g. Code with Mosh"
                                        value={newCourse.instructor}
                                        onChange={e => setNewCourse({ ...newCourse, instructor: e.target.value })}
                                    />
                                </Field>
                                <Field label="Target Days to Finish" htmlFor="course-days">
                                    <input
                                        id="course-days"
                                        type="number"
                                        inputMode="numeric"
                                        className={INPUT_CLASS}
                                        placeholder="e.g. 7"
                                        value={newCourse.daysLeft}
                                        onChange={e => setNewCourse({ ...newCourse, daysLeft: parseInt(e.target.value) || 0 })}
                                    />
                                </Field>
                                <div className="sm:col-span-2">
                                    <Field label="Description" htmlFor="course-description">
                                        <textarea
                                            id="course-description"
                                            className={TEXTAREA_CLASS}
                                            rows={2}
                                            placeholder="Short description..."
                                            value={newCourse.description}
                                            onChange={e => setNewCourse({ ...newCourse, description: e.target.value })}
                                        ></textarea>
                                    </Field>
                                </div>
                            </div>
                        </div>

                        {/* Add Videos */}
                        <div className="space-y-4 border-t border-border pt-4">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Add Videos</h3>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="min-w-0 flex-1">
                                    <Field label="Video Title" htmlFor="video-title">
                                        <input
                                            id="video-title"
                                            type="text"
                                            className={INPUT_CLASS}
                                            placeholder="Video Title"
                                            value={newVideoInput.title}
                                            onChange={e => setNewVideoInput({ ...newVideoInput, title: e.target.value })}
                                        />
                                    </Field>
                                </div>
                                <div className="flex items-end gap-2">
                                    <div className="min-w-0 flex-1 sm:w-36 sm:flex-none">
                                        <Field label="YouTube ID" htmlFor="video-id">
                                            <input
                                                id="video-id"
                                                type="text"
                                                autoCapitalize="none"
                                                autoComplete="off"
                                                className={INPUT_CLASS}
                                                placeholder="YouTube ID"
                                                value={newVideoInput.videoId}
                                                onChange={e => setNewVideoInput({ ...newVideoInput, videoId: e.target.value })}
                                            />
                                        </Field>
                                    </div>
                                    <IconButton icon="add" variant="secondary" aria-label="Add video to course" onClick={handleAddVideoToNewCourse} />
                                </div>
                            </div>

                            {/* Video List Preview */}
                            <ul className="max-h-48 space-y-2 overflow-y-auto rounded-control bg-surface-2 p-2">
                                {newVideos.length > 0 ? newVideos.map((video, idx) => (
                                    <li key={video.id} className="flex min-h-12 items-center justify-between gap-2 rounded-control bg-surface py-1 pl-3 pr-1 text-sm">
                                        <span className="min-w-0 flex-1 truncate">{idx + 1}. {video.title}</span>
                                        <span className="font-mono text-muted">{video.videoId}</span>
                                        <IconButton
                                            icon="close"
                                            aria-label={`Remove ${video.title}`}
                                            onClick={() => setNewVideos(newVideos.filter(v => v.id !== video.id))}
                                        />
                                    </li>
                                )) : (
                                    <li className="py-4 text-center text-sm text-muted">No videos added yet.</li>
                                )}
                            </ul>
                        </div>

                        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
                            <Button variant="ghost" onClick={() => setShowImportModal(false)}>Cancel</Button>
                            <Button onClick={handleCreateCourse} disabled={!newCourse.title || newVideos.length === 0}>
                                Create Course
                            </Button>
                        </div>
                    </div>
                </Sheet>

                {/* Delete confirmation */}
                <Sheet open={courseToDelete !== null} onClose={() => setCourseToDelete(null)} title="Delete this course?">
                    <div className="space-y-4">
                        <p className="text-base text-text">
                            {courseToDelete ? `"${courseToDelete.title}" and your progress in it will be removed from this browser.` : ''}
                        </p>
                        <div className="flex flex-wrap justify-end gap-3">
                            <Button variant="ghost" onClick={() => setCourseToDelete(null)}>Cancel</Button>
                            <Button variant="danger" onClick={handleConfirmDelete}>Delete course</Button>
                        </div>
                    </div>
                </Sheet>
            </div>
        );
    }

    // --- Player View ---
    if (!activeCourse) return null;

    return (
        <div
            className={cx(
                'flex flex-col gap-4',
                isFocusMode ? 'fixed inset-0 z-[100] overflow-y-auto bg-bg p-4 lg:overflow-hidden' : 'lg:h-[calc(100dvh-12rem)]',
            )}
        >
            {/* Minimal Header */}
            <div className="flex shrink-0 items-center justify-between gap-2">
                <Button variant="ghost" icon="arrow_back" onClick={() => setView('dashboard')} className="-ml-2">
                    Back to Library
                </Button>
                <h2 className="hidden max-w-md truncate text-sm font-bold text-text md:block">{activeCourse.title}</h2>
                <IconButton
                    icon={isFocusMode ? 'fullscreen_exit' : 'fullscreen'}
                    variant={isFocusMode ? 'secondary' : 'ghost'}
                    aria-label={isFocusMode ? 'Exit focus mode' : 'Enter focus mode'}
                    aria-pressed={isFocusMode}
                    onClick={() => setIsFocusMode(!isFocusMode)}
                />
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row lg:gap-6">
                {/* Main Video Area */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="aspect-video w-full overflow-hidden rounded-card bg-black shadow-float lg:aspect-auto lg:min-h-0 lg:flex-1">
                        <iframe
                            className="h-full w-full"
                            src={getEmbedUrl(activeVideo!)}
                            title={activeVideo?.title || 'Video'}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        ></iframe>
                    </div>
                    {activeVideo && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="break-words text-xl font-bold text-text">{activeVideo.title}</h2>
                                {activeVideo.playlistId ? (
                                    <p className="flex items-center gap-1 text-sm text-muted">
                                        <Icon name="playlist_play" className="text-xl" />
                                        Playlist Content Managed by YouTube
                                    </p>
                                ) : (
                                    <p className="text-sm text-muted">{activeCourse.instructor}, Lesson {activeCourse.videos.indexOf(activeVideo) + 1} of {activeCourse.totalLessons}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => toggleCompletion(activeCourseId!, activeVideoId!)}
                                    className={cx(
                                        'inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-base font-semibold text-text transition-colors',
                                        FOCUS_RING,
                                        activeVideo.completed ? 'border-success bg-surface' : 'border-border bg-surface hover:bg-surface-2',
                                    )}
                                >
                                    <Icon name={activeVideo.completed ? 'check_circle' : 'circle'} className={cx('text-xl', activeVideo.completed && 'text-success')} />
                                    {activeVideo.completed ? 'Completed' : 'Mark Complete'}
                                </button>
                                <div className="hidden lg:block">
                                    <IconButton
                                        icon={sidebarOpen ? 'last_page' : 'first_page'}
                                        aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
                                        aria-expanded={sidebarOpen}
                                        onClick={() => setSidebarOpen(!sidebarOpen)}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <aside
                    className={cx(
                        'flex min-h-0 flex-col rounded-card border border-border bg-surface lg:w-80 lg:shrink-0',
                        !sidebarOpen && 'lg:hidden',
                    )}
                >
                    <div className="border-b border-border p-2">
                        <Segmented
                            aria-label="Sidebar section"
                            options={SIDEBAR_TABS}
                            value={sidebarTab}
                            onChange={setSidebarTab}
                            className="w-full"
                        />
                    </div>

                    <div className="max-h-96 flex-1 overflow-y-auto lg:max-h-none">
                        {sidebarTab === 'chapters' && (
                            <ul className="divide-y divide-border">
                                {activeCourse.videos.map((video, idx) => (
                                    <li key={video.id}>
                                        <button
                                            type="button"
                                            onClick={() => handleVideoSelect(video.id)}
                                            aria-current={activeVideoId === video.id ? 'true' : undefined}
                                            className={cx(
                                                'flex min-h-14 w-full items-start gap-3 border-l-2 p-4 text-left transition-colors hover:bg-surface-2',
                                                FOCUS_RING,
                                                activeVideoId === video.id ? 'border-primary bg-primary/5' : 'border-transparent',
                                            )}
                                        >
                                            <span className="mt-0.5 flex w-5 shrink-0 justify-center">
                                                {video.completed ? (
                                                    <Icon name="check_circle" className="text-xl text-success" />
                                                ) : activeVideoId === video.id ? (
                                                    <Icon name="play_circle" className="text-xl text-primary" />
                                                ) : (
                                                    <span className="font-mono text-sm text-muted">{String(idx + 1).padStart(2, '0')}</span>
                                                )}
                                            </span>
                                            <span className="min-w-0">
                                                <span className={cx('mb-1 block text-base font-medium', activeVideoId === video.id ? 'text-primary' : 'text-text')}>
                                                    {video.title}
                                                </span>
                                                <span className="block text-sm text-muted">{video.duration}</span>
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {sidebarTab === 'notes' && (
                            <div className="flex h-full flex-col p-4">
                                <label htmlFor="video-notes" className="mb-2 flex items-center gap-1 text-sm font-semibold text-text">
                                    <Icon name="edit_note" className="text-xl" />
                                    Notes for current video
                                </label>
                                <textarea
                                    id="video-notes"
                                    className={cx(TEXTAREA_CLASS, 'min-h-40 flex-1 leading-relaxed')}
                                    placeholder="Type your notes here... (e.g., specific timestamp #10:23)"
                                    value={activeNote}
                                    onChange={(e) => handleNoteChange(e.target.value)}
                                ></textarea>
                                <Button
                                    variant="secondary"
                                    className="mt-3 w-full"
                                    disabled={!activeNote.trim() || !activeVideo}
                                    onClick={() => {
                                        if (!activeVideo || !activeNote.trim()) return;
                                        const text = `# ${activeVideo.title}\n\n${activeNote}`;
                                        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
                                        const url = URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = `${activeVideo.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video'}-notes.md`;
                                        document.body.appendChild(a);
                                        a.click();
                                        a.remove();
                                        URL.revokeObjectURL(url);
                                    }}
                                >
                                    Download Notes
                                </Button>
                            </div>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    );
}
