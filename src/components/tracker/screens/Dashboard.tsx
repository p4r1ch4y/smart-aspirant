
import React, { useState, useMemo, useEffect } from 'react';
import { AppState, Task, TaskStatus, StudyResource, Course, CustomHabit, DayPlan, RoadmapItem } from '@/types/tracker';
import { Button } from '@/components/tracker/Button';
import { recalibrateSchedule, getStudyResources, analyzeCourseContent, aiErrorMessage } from '@/services/geminiService';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { ActivityGraph } from '@/components/tracker/ActivityGraph';
import { NotebookLMGuide } from '@/components/tracker/NotebookLMGuide';
import { DataSettings } from '@/components/tracker/DataSettings';
import { HabitGrid } from '@/components/tracker/HabitGrid';
import { CourseCalendarModal } from '@/components/tracker/CourseCalendarModal';
import { SubjectGraphModal } from '@/components/tracker/SubjectGraphModal';
import { SmartAddTask } from '@/components/tracker/SmartAddTask';
import { AchievementsModal } from '@/components/tracker/AchievementsModal';
import { DailyReflectionModal } from '@/components/tracker/DailyReflectionModal';
import { AiKeyTestModal } from '@/components/settings/AiKeyTestModal';
import { triggerConfetti, triggerSmallConfetti } from '@/services/confetti';
import { getRandomQuote } from '@/services/quotes';
import { generateICS, downloadICS } from '@/utils/calendar';
import { v4 as uuidv4 } from 'uuid';
import { toLocalDateKey } from '@/utils/date';

interface Props {
  state: AppState;
  onUpdateState: (newState: Partial<AppState>) => void;
  onStartTask: (taskId: string) => void;
}

// --- SUB-COMPONENTS ---

// Dependency Modal (unchanged)
const DependencyModal = ({ 
  task, 
  allTasks, 
  onSave, 
  onClose 
}: { 
  task: Task, 
  allTasks: Task[], 
  onSave: (dependencies: string[]) => void, 
  onClose: () => void 
}) => {
  const [selected, setSelected] = useState<string[]>(task.dependencies || []);

  const toggleDep = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(s => s !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  const availableTasks = allTasks.filter(t => t.id !== task.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-sm border border-slate-800">
        <div className="p-4 border-b border-slate-800">
          <h3 className="font-bold text-slate-100">Prerequisites</h3>
          <p className="text-xs text-slate-400">Select tasks that must be done before &quot;{task.title}&quot;</p>
        </div>
        <div className="p-4 max-h-60 overflow-y-auto space-y-2">
          {availableTasks.length === 0 && <p className="text-slate-500 text-sm">No other tasks available.</p>}
          {availableTasks.map(t => (
            <div 
              key={t.id} 
              onClick={() => toggleDep(t.id)}
              className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 transition-colors ${
                selected.includes(t.id) 
                  ? 'bg-indigo-900/30 border-indigo-500 text-slate-100' 
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
              }`}
            >
               <div className={`w-4 h-4 rounded border flex items-center justify-center ${selected.includes(t.id) ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                 {selected.includes(t.id) && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
               </div>
               <div className="flex-1 overflow-hidden">
                 <p className="text-sm font-medium truncate">{t.title}</p>
                 <span className={`text-[10px] uppercase tracking-wider ${t.status === TaskStatus.COMPLETED ? 'text-green-500' : 'text-slate-500'}`}>
                   {t.status}
                 </span>
               </div>
            </div>
          ))}
        </div>
        <div className="p-4 flex gap-2">
          <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={() => onSave(selected)} className="flex-1">Save</Button>
        </div>
      </div>
    </div>
  );
};

// Add Course Modal (unchanged)
const AddCourseModal = ({ 
    userGoal,
    onSave, 
    onClose 
}: { 
    userGoal: string,
    onSave: (course: Course) => void, 
    onClose: () => void 
}) => {
    const [name, setName] = useState('');
    const [url, setUrl] = useState('');
    const [context, setContext] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const { hasKey } = useGeminiKey();

    const handleSave = async () => {
        if (!name.trim()) return;
        setAnalyzing(true);
        
        let newCourse: Course = {
            id: uuidv4(),
            name: name,
            contextUrl: url,
            rawContext: context
        };
        
        // Analyze only when there is context, a key, and the user has not already seen a failure.
        if (context && hasKey && !analysisError) {
            try {
                const analysis = await analyzeCourseContent(name, context, userGoal);
                newCourse = { ...newCourse, ...analysis };
            } catch (e) {
                // Stay open so the user sees why; a second press saves without analysis.
                setAnalysisError(`${aiErrorMessage(e)} Press save again to keep the course without AI analysis.`);
                setAnalyzing(false);
                return;
            }
        }
        
        onSave(newCourse);
        setAnalyzing(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-md border border-slate-800 flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-slate-800">
                    <h3 className="font-bold text-slate-100">Add New Course / Cohort</h3>
                </div>
                <div className="p-4 space-y-4 overflow-y-auto">
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Course Name</label>
                        <input 
                            className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm mt-1 focus:ring-1 focus:ring-indigo-500 outline-none" 
                            value={name} 
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. System Design 101"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Syllabus Details (Recommended)</label>
                        <p className="text-[10px] text-slate-400 mb-1 leading-snug">
                            Paste the course schedule, syllabus topics, or brochure text here. 
                            <br/><span className="text-indigo-400">The AI uses this to prioritize your tasks and track relevance.</span>
                        </p>
                        <textarea 
                            className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm h-32 resize-none focus:ring-1 focus:ring-indigo-500 outline-none placeholder-slate-600" 
                            value={context} 
                            onChange={e => setContext(e.target.value)} 
                            placeholder="e.g. Week 1: Introduction... Week 2: Deep Dive..."
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Course Link (Optional)</label>
                        <input 
                            className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm mt-1 focus:ring-1 focus:ring-indigo-500 outline-none" 
                            value={url} 
                            onChange={e => setUrl(e.target.value)} 
                            placeholder="https://..." 
                        />
                    </div>
                </div>
                {analysisError && (
                    <p role="alert" className="mx-4 mb-2 text-xs text-rose-400 bg-rose-900/20 border border-rose-900/50 rounded p-2">{analysisError}</p>
                )}
                {!hasKey && context && (
                    <p className="mx-4 mb-2 text-xs text-slate-400">Add your Gemini key in Settings to get AI analysis. The course saves fine without it.</p>
                )}
                <div className="p-4 flex gap-2 border-t border-slate-800">
                    <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
                    <Button onClick={handleSave} isLoading={analyzing} disabled={!name} className="flex-1">
                        {analyzing ? 'Analyzing...' : analysisError ? 'Add without analysis' : 'Add Course'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

// Course Editor Modal
const CourseEditorModal = ({ 
    course, 
    userGoal,
    onSave, 
    onClose 
}: { 
    course: Course, 
    userGoal: string,
    onSave: (updated: Course) => void, 
    onClose: () => void 
}) => {
    const [name, setName] = useState(course.name);
    const [url, setUrl] = useState(course.contextUrl || '');
    const [context, setContext] = useState(course.rawContext || '');
    const [analyzing, setAnalyzing] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    const { hasKey } = useGeminiKey();

    const handleSave = async () => {
        setAnalyzing(true);
        let updatedCourse = { ...course, name, contextUrl: url, rawContext: context };
        
        // If content changed, re-analyze (only with a key, and not again after a shown failure)
        if (context && context !== course.rawContext && hasKey && !analysisError) {
            try {
                const analysis = await analyzeCourseContent(name, context, userGoal);
                updatedCourse = { ...updatedCourse, ...analysis };
            } catch (e) {
                setAnalysisError(`${aiErrorMessage(e)} Press save again to keep your changes without re-analysis.`);
                setAnalyzing(false);
                return;
            }
        }
        
        onSave(updatedCourse);
        setAnalyzing(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm">
            <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-md border border-slate-800 flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-slate-800">
                    <h3 className="font-bold text-slate-100">Edit Course Details</h3>
                </div>
                <div className="p-4 space-y-4 overflow-y-auto">
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Course Name</label>
                        <input className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm mt-1" value={name} onChange={e => setName(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Course Link (Optional)</label>
                        <input className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm mt-1" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-500 uppercase">Syllabus / Brochure Context</label>
                        <p className="text-[10px] text-slate-400 mb-1">Paste the schedule or brochure text here. AI will analyze this to give you smart recommendations.</p>
                        <textarea className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 text-sm h-32 resize-none" value={context} onChange={e => setContext(e.target.value)} />
                    </div>
                    
                    {course.relevanceToGoal && (
                        <div className="bg-indigo-900/20 border border-indigo-500/30 p-3 rounded-lg">
                            <h4 className="text-xs font-bold text-indigo-300 uppercase mb-1">Current AI Insight</h4>
                            <p className="text-xs text-slate-300">{course.relevanceToGoal}</p>
                        </div>
                    )}
                </div>
                {analysisError && (
                    <p role="alert" className="mx-4 mb-2 text-xs text-rose-400 bg-rose-900/20 border border-rose-900/50 rounded p-2">{analysisError}</p>
                )}
                {!hasKey && context && (
                    <p className="mx-4 mb-2 text-xs text-slate-400">Add your Gemini key in Settings to get AI analysis. The course saves fine without it.</p>
                )}
                <div className="p-4 flex gap-2 border-t border-slate-800">
                    <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
                    <Button onClick={handleSave} isLoading={analyzing} className="flex-1">{analysisError ? 'Save without analysis' : 'Save & Analyze'}</Button>
                </div>
            </div>
        </div>
    );
};

// Class Attendance Widget
const ClassTracker = ({ 
  courses, 
  history,
  userGoal,
  onLogAttendance,
  onUpdateCourse,
  onAddCourse,
  onOpenCalendar,
  onOpenGraph
}: { 
  courses: Course[], 
  history: DayPlan[],
  userGoal: string,
  onLogAttendance: (course: Course, present: boolean) => void,
  onUpdateCourse: (course: Course) => void,
  onAddCourse: () => void,
  onOpenCalendar: (course: Course) => void,
  onOpenGraph: (course: Course) => void
}) => {
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);

  return (
    <>
    {editingCourseId && (
        <CourseEditorModal 
            course={courses.find(c => c.id === editingCourseId)!}
            userGoal={userGoal}
            onSave={(updated) => {
                onUpdateCourse(updated);
                setEditingCourseId(null);
            }}
            onClose={() => setEditingCourseId(null)}
        />
    )}
    
    <div className="mb-6 bg-slate-900 rounded-xl border border-slate-800 p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <span>🏫</span> Smart Course Tracker
        </h3>
        <button 
            onClick={onAddCourse}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 bg-indigo-900/10 px-2 py-1 rounded border border-indigo-500/20 hover:border-indigo-500/40 transition-all"
        >
            + Add Course
        </button>
      </div>

      <div className="space-y-3">
        {courses.length === 0 && (
            <div className="text-center py-6 border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50">
                <p className="text-sm text-slate-500 mb-2">No courses tracked yet.</p>
                <button onClick={onAddCourse} className="text-xs text-indigo-400 hover:underline">Add your classes</button>
            </div>
        )}
        {courses.map(course => {
          // Calculate stats
          const courseTasks = history.flatMap(d => d.tasks).filter(t => t.subject === course.name);
          const totalLogged = courseTasks.length;
          const completed = courseTasks.filter(t => t.status === TaskStatus.COMPLETED).length;
          const attendanceRate = totalLogged > 0 ? Math.round((completed / totalLogged) * 100) : 0;
          
          return (
          <div key={course.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 transition-colors hover:border-slate-700">
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-200 text-sm">{course.name}</span>
                    {course.importanceScore === 'CRITICAL' && (
                        <span className="bg-rose-900/20 text-rose-400 text-[10px] font-bold px-1.5 py-0.5 rounded border border-rose-900/30">CRITICAL</span>
                    )}
                     {course.importanceScore === 'HIGH' && (
                        <span className="bg-orange-900/20 text-orange-400 text-[10px] font-bold px-1.5 py-0.5 rounded border border-orange-900/30">HIGH PRIORITY</span>
                    )}
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={() => onOpenGraph(course)}
                        className="text-xs text-slate-500 hover:text-indigo-400 border border-slate-700 rounded px-2 py-0.5 hover:border-indigo-500 transition-colors flex items-center gap-1"
                    >
                        <span>📈</span> Graph
                    </button>
                    <button 
                        onClick={() => onOpenCalendar(course)}
                        className="text-xs text-slate-500 hover:text-indigo-400 border border-slate-700 rounded px-2 py-0.5 hover:border-indigo-500 transition-colors flex items-center gap-1"
                    >
                        <span>📅</span> History
                    </button>
                    <button 
                        onClick={() => setEditingCourseId(course.id)}
                        className="text-xs text-slate-500 hover:text-indigo-400 border border-slate-700 rounded px-2 py-0.5 hover:border-indigo-500 transition-colors"
                    >
                        Edit
                    </button>
                </div>
            </div>

            {/* Stats Row */}
            <div className="flex items-center gap-4 text-xs text-slate-500 mb-3 pl-0.5">
               {totalLogged > 0 ? (
                 <div className="flex items-center gap-1.5">
                    <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                       <div 
                         className={`h-full rounded-full ${attendanceRate >= 80 ? 'bg-emerald-500' : attendanceRate >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                         style={{ width: `${attendanceRate}%` }}
                       ></div>
                    </div>
                    <span>{attendanceRate}% Attendance</span>
                 </div>
               ) : (
                  <span className="italic">No classes logged yet</span>
               )}
            </div>

            {course.description && (
                <p className="text-xs text-slate-400 mb-2 line-clamp-2">{course.description}</p>
            )}

            {course.relevanceToGoal && (
                <div className="flex items-start gap-1.5 mb-3 bg-indigo-900/10 p-2 rounded border border-indigo-500/10">
                    <span className="text-indigo-400 text-xs mt-0.5">💡</span>
                    <p className="text-xs text-indigo-200/80 leading-snug">{course.relevanceToGoal}</p>
                </div>
            )}

            <div className="flex gap-2">
              <button 
                onClick={() => onLogAttendance(course, true)}
                className="flex-1 px-3 py-2 text-xs font-medium text-emerald-400 bg-emerald-900/10 border border-emerald-900/30 rounded hover:bg-emerald-900/20 active:scale-95 transition-all"
              >
                ✅ Attended Today
              </button>
              <button 
                onClick={() => onLogAttendance(course, false)}
                className="flex-1 px-3 py-2 text-xs font-medium text-rose-400 bg-rose-900/10 border border-rose-900/30 rounded hover:bg-rose-900/20 active:scale-95 transition-all"
              >
                ❌ Missed Today
              </button>
            </div>
          </div>
        )})}
      </div>
    </div>
    </>
  );
};

// Recovery Agent Widget (unchanged)
const RecoveryAgent = ({ 
  backlogCount, 
  onActivate,
  disabled = false,
}: { 
  backlogCount: number, 
  onActivate: () => void,
  /** True when the AI cannot run (no key saved). */
  disabled?: boolean,
}) => {
  if (backlogCount === 0) return null;

  return (
    <div className="mb-6 bg-gradient-to-r from-amber-900/20 to-orange-900/10 border border-orange-500/30 rounded-xl p-5 relative overflow-hidden group">
      <div className="absolute right-0 top-0 -mr-4 -mt-4 w-24 h-24 bg-orange-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>
      
      <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
           <h3 className="font-bold text-orange-200 flex items-center gap-2">
             <span>🚑</span> Backlog Detected
           </h3>
           <p className="text-sm text-orange-200/70 mt-1 max-w-sm">
             You have {backlogCount} items pending. Don&apos;t let them pile up.
           </p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1">
          <Button onClick={onActivate} disabled={disabled} className="bg-orange-600 hover:bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-900/20 whitespace-nowrap text-sm">
             Create 1-Hour Recovery Plan
          </Button>
          {disabled && <span className="text-[11px] text-orange-200/70">Needs your Gemini key (Settings)</span>}
        </div>
      </div>
    </div>
  );
};

// Add Habit Modal
const AddHabitModal = ({ onClose, onAdd }: { onClose: () => void, onAdd: (name: string, color: string) => void }) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState('indigo');
    
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in">
           <div className="bg-slate-900 p-6 rounded-xl w-full max-w-xs border border-slate-800">
               <h3 className="font-bold text-slate-100 mb-4">Add Custom Habit</h3>
               <input 
                 className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-slate-100 mb-4 outline-none focus:ring-1 focus:ring-indigo-500"
                 placeholder="e.g. Gym, Meditation"
                 value={name}
                 onChange={e => setName(e.target.value)}
                 autoFocus
               />
               <div className="flex gap-2 mb-6">
                  {['emerald', 'indigo', 'rose', 'amber', 'blue'].map(c => (
                      <button 
                         key={c} 
                         onClick={() => setColor(c)}
                         className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'} bg-${c}-500`}
                      />
                  ))}
               </div>
               <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
                  <Button className="flex-1" disabled={!name} onClick={() => onAdd(name, color)}>Create</Button>
               </div>
           </div>
        </div>
    );
}

// --- MAIN COMPONENT ---

const RECALIBRATION_MESSAGES = [
  "Analyzing energy levels...",
  "Checking backlog items...",
  "Finding optimal time slots...",
  "Prioritizing critical tasks...",
  "Recalibrating your flow...",
] as const;

export const Dashboard: React.FC<Props> = ({ state, onUpdateState, onStartTask }) => {
  const [isRecalibrating, setIsRecalibrating] = useState(false);
  const { hasKey } = useGeminiKey();
  // Short-lived message for AI failures; the plan is never changed when one shows.
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const showAiNotice = (message: string) => {
    setAiNotice(message);
    setTimeout(() => setAiNotice(null), 6000);
  };
  const [recalibrationStep, setRecalibrationStep] = useState(0);
  const recalibrationMessage = RECALIBRATION_MESSAGES[recalibrationStep];
  const [energyLevel, setEnergyLevel] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM');
  const [showRecalibrateMenu, setShowRecalibrateMenu] = useState(false);
  const [showNotebookGuide, setShowNotebookGuide] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAiTestModal, setShowAiTestModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'PLAN' | 'RESOURCES' | 'ROADMAP'>('PLAN');
  const [resourceSubjectFilter, setResourceSubjectFilter] = useState<string>('ALL');
  const [editingDependencyId, setEditingDependencyId] = useState<string | null>(null);
  const [showBacklog, setShowBacklog] = useState(false);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showSyncToast, setShowSyncToast] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showReflection, setShowReflection] = useState(false);
  const [calendarCourse, setCalendarCourse] = useState<Course | null>(null);
  const [subjectGraph, setSubjectGraph] = useState<string | null>(null);
  const [dailyQuote] = useState(getRandomQuote());
  
  // AI Resources State
  const [aiResources, setAiResources] = useState<StudyResource[]>([]);
  const [loadingAiResources, setLoadingAiResources] = useState(false);
  const [aiResourcesError, setAiResourcesError] = useState<string | null>(null);

  // DnD State
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  // Description Expand State
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(new Set());

  // Available Subjects for Resources
  const availableSubjects = useMemo(() => {
    const s = new Set<string>();
    state.roadmap.forEach(r => s.add(r.subject));
    state.currentDayPlan?.tasks.forEach(t => s.add(t.subject));
    return Array.from(s).sort();
  }, [state.roadmap, state.currentDayPlan]);

  // Context for Resource search
  const currentPendingTask = state.currentDayPlan?.tasks.find(t => t.status === TaskStatus.PENDING);
  const defaultTopic = currentPendingTask?.topic || state.userProfile?.mainGoal || "Learning";
  
  const resourceTopic = resourceSubjectFilter === 'ALL' 
      ? defaultTopic 
      : `${resourceSubjectFilter} concepts`; 
  
  const specificSubject = resourceSubjectFilter !== 'ALL' ? resourceSubjectFilter : undefined;

  // Group Roadmap by Week
  const roadmapByWeek = useMemo(() => {
      const grouped: Record<number, RoadmapItem[]> = {};
      state.roadmap.forEach(item => {
          if (!grouped[item.week]) grouped[item.week] = [];
          grouped[item.week].push(item);
      });
      return grouped;
  }, [state.roadmap]);

  // Cycle recalibration messages. The step is reset to 0 wherever recalibration starts.
  useEffect(() => {
    if (!isRecalibrating) return;
    const interval = setInterval(() => {
        setRecalibrationStep(step => (step + 1) % RECALIBRATION_MESSAGES.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [isRecalibrating]);

  // Fetch AI Resources when tab or filter changes
  useEffect(() => {
    if (activeTab === 'RESOURCES' && hasKey) {
      let cancelled = false;
      const fetchResources = async () => {
        setLoadingAiResources(true);
        setAiResourcesError(null);
        try {
           const query = resourceSubjectFilter === 'ALL' ? defaultTopic : resourceSubjectFilter;
           const resources = await getStudyResources(query, specificSubject);
           if (!cancelled) setAiResources(resources);
        } catch (error) {
           if (!cancelled) {
             setAiResources([]);
             setAiResourcesError(aiErrorMessage(error));
           }
        } finally {
           if (!cancelled) setLoadingAiResources(false);
        }
      };
      
      void fetchResources();
      return () => { cancelled = true; };
    }
  }, [activeTab, hasKey, resourceSubjectFilter, defaultTopic, specificSubject]);


  const handleTaskAction = (taskId: string, action: 'COMPLETE' | 'SKIP', event?: React.MouseEvent) => {
    if (!state.currentDayPlan) return;

    if (action === 'COMPLETE') {
       // Trigger confetti at click position or center
       if (event) {
           triggerSmallConfetti(event.clientX / window.innerWidth, event.clientY / window.innerHeight);
       } else {
           triggerSmallConfetti(0.5, 0.5);
       }
    }

    const newTasks = state.currentDayPlan.tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, status: action === 'COMPLETE' ? TaskStatus.COMPLETED : TaskStatus.SKIPPED };
      }
      return t;
    });

    const newBacklog = [...state.backlog];
    if (action === 'SKIP') {
      const skippedTask = state.currentDayPlan.tasks.find(t => t.id === taskId);
      if (skippedTask) newBacklog.push(skippedTask);
    }

    let newXP = state.userProfile?.xp || 0;
    if (action === 'COMPLETE') newXP += 50;

    onUpdateState({
      currentDayPlan: { ...state.currentDayPlan, tasks: newTasks },
      backlog: newBacklog,
      userProfile: state.userProfile ? { ...state.userProfile, xp: newXP } : null
    });
  };

  const handleUpdateDependencies = (dependencies: string[]) => {
    if (!state.currentDayPlan || !editingDependencyId) return;

    const newTasks = state.currentDayPlan.tasks.map(t => {
      if (t.id === editingDependencyId) {
        return { ...t, dependencies };
      }
      return t;
    });

    onUpdateState({
      currentDayPlan: { ...state.currentDayPlan, tasks: newTasks }
    });
    setEditingDependencyId(null);
  };

  const handleUpdateConfidence = (taskId: string, level: number) => {
    if (!state.currentDayPlan) return;
    const newTasks = state.currentDayPlan.tasks.map(t => 
      t.id === taskId ? { ...t, confidence: level } : t
    );
    onUpdateState({
      currentDayPlan: { ...state.currentDayPlan, tasks: newTasks }
    });
  };

  const handleExportCalendar = () => {
      if (!state.currentDayPlan) return;
      const icsContent = generateICS(state.currentDayPlan);
      downloadICS(`adaptive-plan-${toLocalDateKey()}.ics`, icsContent);
  };

  const handleSimplify = () => {
      if (!state.currentDayPlan) return;
      
      setRecalibrationStep(0);
      setIsRecalibrating(true); // Reuse loading state

      // 1. Filter tasks
      const coreTasks = state.currentDayPlan.tasks.filter(t => t.type === 'CORE' || t.status === TaskStatus.COMPLETED);
      const nonCoreTasks = state.currentDayPlan.tasks.filter(t => t.type !== 'CORE' && t.status !== TaskStatus.COMPLETED);

      // 2. Reduce duration of pending core tasks
      const optimizedCoreTasks = coreTasks.map(t => {
          if (t.status === TaskStatus.PENDING) {
              return { ...t, durationMinutes: Math.max(15, Math.floor(t.durationMinutes * 0.75)) };
          }
          return t;
      });

      // 3. Move non-core to backlog
      const tasksToMove = nonCoreTasks.map(t => ({ 
          ...t, 
          status: TaskStatus.PENDING,
          title: `(Bumped) ${t.title}` 
      }));

      const newBacklog = [...tasksToMove, ...state.backlog];

      // 4. Update state with visual delay
      setTimeout(() => {
          onUpdateState({
              currentDayPlan: {
                  ...state.currentDayPlan!,
                  tasks: optimizedCoreTasks,
                  aiReasoning: "Panic Mode Activated: We've cut non-essential tasks and shortened study blocks to help you survive the day."
              },
              backlog: newBacklog
          });
          setIsRecalibrating(false);
          setShowRecalibrateMenu(false);
      }, 800);
  };

  const handleRecalibrate = async (mode: 'NORMAL' | 'RECOVERY' = 'NORMAL') => {
    if (!state.userProfile || !state.currentDayPlan) return;
    if (!hasKey) {
      showAiNotice('Recalibrate needs your Gemini key. Add it in Settings. Your plan was not changed.');
      return;
    }
    setRecalibrationStep(0);
    setIsRecalibrating(true);

    try {
      const pendingMinutes = state.userProfile.availabilityHours * 60 * 0.7;

      const result = await recalibrateSchedule(
        state.userProfile,
        state.currentDayPlan.tasks,
        state.backlog,
        energyLevel,
        pendingMinutes,
        mode
      );

      if (result.tasks.length === 0) {
        // Every suggested task was invalid; replanning with nothing would empty the day.
        showAiNotice('The AI did not suggest any usable tasks. Your plan was not changed.');
        return;
      }

      const generatedTasks = result.tasks.map((t) => ({
        ...t,
        id: uuidv4(),
        status: TaskStatus.PENDING
      }));

      // Handle dependencies from AI response
      const finalTasks = generatedTasks.map((t, idx, arr) => {
          const depIndices: number[] = t.dependencyIndices || [];
          const depIds = depIndices.map(i => arr[i]?.id).filter(Boolean);
          return { ...t, dependencies: depIds };
      });

      let newPlanTasks = [...state.currentDayPlan.tasks];
      let newBacklog = [...state.backlog];

      if (mode === 'RECOVERY') {
         newPlanTasks = [...finalTasks, ...newPlanTasks];
         newBacklog = newBacklog.slice(Math.min(newBacklog.length, finalTasks.length * 2)); 
      } else {
         // Keep what the student already finished; only the open work is replanned.
         const completed = state.currentDayPlan.tasks.filter(t => t.status === TaskStatus.COMPLETED);
         newPlanTasks = [...completed, ...finalTasks];
         newBacklog = state.backlog.filter(b => !finalTasks.some(nt => nt.title === b.title));
      }

      onUpdateState({
        currentDayPlan: {
          ...state.currentDayPlan,
          tasks: newPlanTasks,
          energyLevel: energyLevel,
          aiReasoning: result.reasoning
        },
        backlog: newBacklog
      });

      setShowRecalibrateMenu(false);
    } catch (error) {
      // Nothing was changed; tell the user why.
      showAiNotice(`${aiErrorMessage(error)} Your plan was not changed.`);
    } finally {
      setIsRecalibrating(false);
    }
  };

  const handleLogAttendance = (course: Course, present: boolean) => {
     if (present) {
        const newXP = (state.userProfile?.xp || 0) + 20;
        onUpdateState({
            userProfile: state.userProfile ? { ...state.userProfile, xp: newXP } : null
        });
     } else {
        const missedTask: Task = {
            id: uuidv4(),
            title: `Catch up: ${course.name}`,
            description: `Review materials for missed ${course.name} class.`,
            durationMinutes: 60,
            status: TaskStatus.PENDING,
            type: 'CORE',
            subject: course.name,
            topic: 'Missed Class'
        };
        onUpdateState({
            backlog: [missedTask, ...state.backlog]
        });
     }
  };

  // Bulk History Update from Calendar
  const handleCalendarSave = (updates: { date: string, status: 'PRESENT' | 'ABSENT' | 'NONE' }[]) => {
      if (!calendarCourse) return;
      
      const newHistory = [...(state.history || [])];
      const newBacklog = [...state.backlog];
      let xpAdded = 0;

      updates.forEach(up => {
          // Find or create day in history
          const dayIndex = newHistory.findIndex(h => h.id === up.date);
          const day = dayIndex > -1 ? { ...newHistory[dayIndex] } : {
              id: up.date,
              date: new Date(up.date).toISOString(),
              tasks: [],
              energyLevel: 'MEDIUM' as const
          };
          
          // Remove existing task for this course on this day
          day.tasks = day.tasks.filter(t => t.subject !== calendarCourse.name);

          if (up.status === 'PRESENT') {
              const task: Task = {
                  id: uuidv4(),
                  title: `${calendarCourse.name} Class`,
                  description: 'Attended via Calendar History',
                  durationMinutes: 60,
                  status: TaskStatus.COMPLETED,
                  type: 'CORE',
                  subject: calendarCourse.name,
                  topic: 'History Log',
                  confidence: 3
              };
              day.tasks.push(task);
              xpAdded += 20;
          } else if (up.status === 'ABSENT') {
              const task: Task = {
                  id: uuidv4(),
                  title: `${calendarCourse.name} Class`,
                  description: 'Marked Absent via Calendar History',
                  durationMinutes: 60,
                  status: TaskStatus.SKIPPED,
                  type: 'CORE',
                  subject: calendarCourse.name,
                  topic: 'History Log'
              };
              day.tasks.push(task);
              
              // Add to backlog for recovery
              const recoveryTask: Task = {
                  id: uuidv4(),
                  title: `Catch up: ${calendarCourse.name} (${up.date})`,
                  description: `Review materials for missed class on ${up.date}.`,
                  durationMinutes: 45,
                  status: TaskStatus.PENDING,
                  type: 'RECOVERY',
                  subject: calendarCourse.name,
                  topic: 'Missed Class'
              };
              newBacklog.push(recoveryTask);
          }

          if (dayIndex > -1) newHistory[dayIndex] = day;
          else {
              // Insert in correct sorted order? Or just push and sort later. 
              // App.tsx sorts history on load, but let's push for now.
              newHistory.push(day);
          }
      });
      
      // Sort history by date
      newHistory.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      onUpdateState({
          history: newHistory,
          backlog: newBacklog,
          userProfile: state.userProfile ? { ...state.userProfile, xp: (state.userProfile.xp || 0) + xpAdded } : null
      });
  };

  const handleUpdateCourse = (updatedCourse: Course) => {
      if (!state.userProfile) return;
      const newCourses = state.userProfile.courses.map(c => c.id === updatedCourse.id ? updatedCourse : c);
      onUpdateState({
          userProfile: { ...state.userProfile, courses: newCourses }
      });
  };

  const handleAddCourse = (newCourse: Course) => {
      if (!state.userProfile) return;
      onUpdateState({
          userProfile: { ...state.userProfile, courses: [...state.userProfile.courses, newCourse] }
      });
  };

  const handleAddTask = (newTask: Task) => {
      if (!state.currentDayPlan) return;
      const newTasks = [...state.currentDayPlan.tasks, newTask];
      onUpdateState({
          currentDayPlan: { ...state.currentDayPlan, tasks: newTasks }
      });
  };

  // Habits Logic
  const handleAddHabit = (name: string, color: string) => {
     if (!state.userProfile) return;
     const newHabit: CustomHabit = {
        id: uuidv4(),
        name,
        color,
        history: []
     };
     onUpdateState({
        userProfile: {
            ...state.userProfile,
            customHabits: [...state.userProfile.customHabits, newHabit]
        }
     });
     setShowAddHabit(false);
  };

  const handleToggleHabit = (habitId: string, dateStr: string) => {
     if (!state.userProfile) return;
     const habits = state.userProfile.customHabits.map(h => {
        if (h.id === habitId) {
             const exists = h.history.includes(dateStr);
             const newHistory = exists 
                ? h.history.filter(d => d !== dateStr)
                : [...h.history, dateStr];
             
             if (!exists && dateStr === toLocalDateKey()) {
                 triggerConfetti();
             }
             return { ...h, history: newHistory };
        }
        return h;
     });
     onUpdateState({
        userProfile: { ...state.userProfile, customHabits: habits }
     });
  };

  const handleSyncClick = () => {
      setShowSyncToast(true);
      setTimeout(() => setShowSyncToast(false), 2000);
  };

  const playBriefing = () => {
    if (!window.speechSynthesis) return;
    const name = state.userProfile?.name || "Student";
    const pending = state.currentDayPlan?.tasks.filter(t => t.status === TaskStatus.PENDING).length || 0;
    const streak = state.userProfile?.streak || 0;
    
    const text = `Good morning ${name}. "${dailyQuote.text}". You are on a ${streak} day streak. Today you have ${pending} tasks remaining. Your main goal is to ${state.userProfile?.mainGoal}. Let's get started.`;
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // DnD Handlers (Simplified for brevity, same as previous)
  const handleDragStart = (e: React.DragEvent, taskId: string, source: 'PLAN' | 'BACKLOG') => {
    e.dataTransfer.setData('taskId', taskId);
    e.dataTransfer.setData('source', source);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTaskId(taskId);
  };
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
  const handleDrop = (e: React.DragEvent, targetId: string | null, targetSource: 'PLAN' | 'BACKLOG') => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const source = e.dataTransfer.getData('source') as 'PLAN' | 'BACKLOG';
    if (!taskId || !state.currentDayPlan) return;
    if (taskId === targetId) return;

    const newPlanTasks = [...state.currentDayPlan.tasks];
    const newBacklog = [...state.backlog];
    let task: Task | undefined;
    
    if (source === 'PLAN') {
        const idx = newPlanTasks.findIndex(t => t.id === taskId);
        if (idx > -1) { task = newPlanTasks[idx]; newPlanTasks.splice(idx, 1); }
    } else {
        const idx = newBacklog.findIndex(t => t.id === taskId);
        if (idx > -1) { task = newBacklog[idx]; newBacklog.splice(idx, 1); }
    }
    if (!task) return;

    if (targetSource === 'PLAN') {
        if (source === 'BACKLOG') task.status = TaskStatus.PENDING;
        if (targetId) {
            const targetIdx = newPlanTasks.findIndex(t => t.id === targetId);
            if (targetIdx > -1) newPlanTasks.splice(targetIdx, 0, task);
            else newPlanTasks.push(task);
        } else newPlanTasks.push(task);
    } else {
        task.status = TaskStatus.PENDING;
        newBacklog.unshift(task);
    }

    onUpdateState({ currentDayPlan: { ...state.currentDayPlan, tasks: newPlanTasks }, backlog: newBacklog });
    setDraggedTaskId(null);
  };

  const getTaskBlockage = (task: Task) => {
    if (!state.currentDayPlan) return { isBlocked: false, blockers: [] };
    if (!task.dependencies || task.dependencies.length === 0) return { isBlocked: false, blockers: [] };
    const blockers = state.currentDayPlan.tasks.filter(t => 
      task.dependencies?.includes(t.id) && t.status !== TaskStatus.COMPLETED
    );
    return { isBlocked: blockers.length > 0, blockers };
  };

  const toggleTaskExpansion = (taskId: string) => {
      setExpandedTaskIds(prev => {
          const next = new Set(prev);
          if (next.has(taskId)) next.delete(taskId);
          else next.add(taskId);
          return next;
      });
  };

  const handleEndDay = (mood: string, reflection: string) => {
      if (!state.currentDayPlan) return;
      const closedPlan: DayPlan = { ...state.currentDayPlan, mood, reflection };
      const newHistory = [...(state.history || []), closedPlan];
      
      // Sort history to stay clean
      newHistory.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Award XP for reflecting
      const newXP = (state.userProfile?.xp || 0) + 100;

      onUpdateState({
          history: newHistory,
          currentDayPlan: null, // Clear plan to trigger "Generate" for next day
          userProfile: state.userProfile ? { ...state.userProfile, xp: newXP } : null
      });
      setShowReflection(false);
      triggerConfetti();
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 relative">
      {/* Modals */}
      {showNotebookGuide && (
        <NotebookLMGuide state={state} onClose={() => setShowNotebookGuide(false)} />
      )}
      {showSettings && (
        <DataSettings 
            state={state} 
            onClose={() => setShowSettings(false)} 
            onImport={(newState) => onUpdateState(newState)}
        />
      )}
      {editingDependencyId && state.currentDayPlan && (
        <DependencyModal 
          task={state.currentDayPlan.tasks.find(t => t.id === editingDependencyId)!}
          allTasks={state.currentDayPlan.tasks}
          onSave={handleUpdateDependencies}
          onClose={() => setEditingDependencyId(null)}
        />
      )}
      {showAddHabit && (
          <AddHabitModal onClose={() => setShowAddHabit(false)} onAdd={handleAddHabit} />
      )}
      {showAddCourse && (
          <AddCourseModal 
            userGoal={state.userProfile?.mainGoal || 'Learning'} 
            onClose={() => setShowAddCourse(false)} 
            onSave={handleAddCourse} 
          />
      )}
      {calendarCourse && (
          <CourseCalendarModal 
              course={calendarCourse}
              history={state.history || []}
              backlog={state.backlog}
              onClose={() => setCalendarCourse(null)}
              onSave={handleCalendarSave}
          />
      )}
      {subjectGraph && (
          <SubjectGraphModal 
              subject={subjectGraph}
              history={state.history || []}
              currentPlan={state.currentDayPlan}
              onClose={() => setSubjectGraph(null)}
          />
      )}
      {showAchievements && state.userProfile && (
          <AchievementsModal 
            profile={state.userProfile} 
            history={state.history || []} 
            onClose={() => setShowAchievements(false)} 
          />
      )}
      {showReflection && state.currentDayPlan && (
          <DailyReflectionModal 
             plan={state.currentDayPlan}
             onClose={() => setShowReflection(false)}
             onComplete={handleEndDay}
          />
      )}
      <AiKeyTestModal open={showAiTestModal} onClose={() => setShowAiTestModal(false)} />

      {/* AI failure notice */}
      {aiNotice && (
          <div role="alert" className="fixed top-20 left-1/2 -translate-x-1/2 max-w-sm bg-rose-700 text-white text-sm px-4 py-2 rounded-lg shadow-lg z-[60]">
              {aiNotice}
          </div>
      )}

      {/* Sync Toast */}
      {showSyncToast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-4 py-2 rounded-full shadow-lg z-[60] animate-bounce">
              🔗 Sync Chain coming soon!
          </div>
      )}

      {/* Header */}
      <header className="bg-slate-900 p-6 border-b border-slate-800 relative z-10 shadow-lg shadow-black/20">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 mr-4">
            <h2 className="text-xl font-bold text-slate-100">Today&apos;s Focus</h2>
            <div className="flex items-center gap-3 text-sm text-slate-400 mt-1">
               <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric'})}</span>
               <button onClick={playBriefing} className="flex items-center gap-1 text-indigo-400 font-medium hover:text-indigo-300 bg-indigo-900/30 border border-indigo-500/30 px-2 py-0.5 rounded-md transition-colors">
                 <span>🔊</span> Briefing
               </button>
            </div>
            {/* Daily Quote */}
            <p className="text-xs text-slate-500 italic mt-2 leading-relaxed border-l-2 border-indigo-500/30 pl-2">
               &quot;{dailyQuote.text}&quot; <span className="text-slate-600 not-italic">- {dailyQuote.author}</span>
            </p>
          </div>
          <div className="flex gap-3 items-center shrink-0">
            <button
                onClick={() => setShowAiTestModal(true)}
                className="flex items-center gap-1 px-3 py-1.5 bg-indigo-900/30 hover:bg-indigo-900/50 border border-indigo-500/40 rounded-lg text-xs font-bold text-indigo-300 transition-colors"
                title="Test Gemini API key"
            >
                ⚡ Test AI
            </button>

            {/* Export to Calendar Button */}
            <button 
                onClick={handleExportCalendar}
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-slate-400 transition-colors"
                title="Export to Calendar (.ics)"
            >
                📅 Export
            </button>

            {/* Sync Chain Placeholder */}
            <button 
                onClick={handleSyncClick}
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-slate-400 transition-colors"
            >
                🔗 Sync Chain
            </button>

            {/* Gamification Stats */}
            <div 
                className="hidden sm:flex items-center gap-3 mr-2 cursor-pointer hover:bg-slate-800 rounded-lg p-1 transition-colors"
                onClick={() => setShowAchievements(true)}
            >
                <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Streak</span>
                    <span className="text-sm font-bold text-orange-500 flex items-center">
                        🔥 {state.userProfile?.streak || 0}
                    </span>
                </div>
                <div className="h-6 w-px bg-slate-800"></div>
                <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">XP</span>
                    <span className="text-sm font-bold text-indigo-400">
                        ✨ {state.userProfile?.xp || 0}
                    </span>
                </div>
            </div>

            <button 
                onClick={() => setShowSettings(true)}
                className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-full transition-colors"
                title="Settings & Data"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-4 border-b border-slate-800 pb-1">
          <button 
            onClick={() => setActiveTab('PLAN')}
            className={`text-sm font-medium pb-2 border-b-2 transition-colors ${activeTab === 'PLAN' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          >
            My Plan
          </button>
          <button 
            onClick={() => setActiveTab('ROADMAP')}
            className={`text-sm font-medium pb-2 border-b-2 transition-colors ${activeTab === 'ROADMAP' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          >
            Roadmap
          </button>
          <button 
            onClick={() => setActiveTab('RESOURCES')}
            className={`text-sm font-medium pb-2 border-b-2 transition-colors ${activeTab === 'RESOURCES' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          >
            Resources
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 bg-slate-950">
        
        {/* Activity Graph Section */}
        <ActivityGraph 
           history={state.history || []} 
           currentPlan={state.currentDayPlan} 
           userName={state.userProfile?.name}
        />

        {activeTab === 'PLAN' && (
          <div className="space-y-6 pb-20">
            
            {/* Smart Add Task (Magic Input) */}
            <SmartAddTask userGoal={state.userProfile?.mainGoal || 'Learning'} onAddTask={handleAddTask} />

            {/* Custom Habits Grid Section */}
            <div>
               <div className="flex justify-between items-center mb-3">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                     <span>✨</span> Custom Habits
                  </h3>
                  <button onClick={() => setShowAddHabit(true)} className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">+ Add Habit</button>
               </div>
               
               <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                  {state.userProfile?.customHabits?.map(habit => (
                     <div key={habit.id} className="bg-slate-900 border border-slate-800 p-3 rounded-xl shrink-0">
                        <HabitGrid 
                           data={habit.history} 
                           colorTheme={habit.color} 
                           days={14} 
                           size="sm" 
                           label={habit.name}
                           onToggle={(date) => handleToggleHabit(habit.id, date)}
                        />
                     </div>
                  ))}
                  {(!state.userProfile?.customHabits || state.userProfile.customHabits.length === 0) && (
                     <div 
                        onClick={() => setShowAddHabit(true)}
                        className="bg-slate-900/50 border border-dashed border-slate-800 p-3 rounded-xl shrink-0 w-32 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500/50 hover:bg-indigo-900/10 transition-all text-slate-500 hover:text-indigo-400"
                     >
                        <span className="text-2xl mb-1">+</span>
                        <span className="text-xs font-medium">Track Habit</span>
                     </div>
                  )}
               </div>
            </div>

            {/* New Widgets */}
            <ClassTracker 
                courses={state.userProfile?.courses || []} 
                history={state.history || []}
                userGoal={state.userProfile?.mainGoal || 'Learning'}
                onLogAttendance={handleLogAttendance}
                onUpdateCourse={handleUpdateCourse}
                onAddCourse={() => setShowAddCourse(true)}
                onOpenCalendar={setCalendarCourse}
                onOpenGraph={(course) => setSubjectGraph(course.name)}
            />
            
            <RecoveryAgent 
                backlogCount={state.backlog.length} 
                onActivate={() => handleRecalibrate('RECOVERY')} 
                disabled={!hasKey || isRecalibrating}
            />

            {state.currentDayPlan?.aiReasoning && (
              <div className="bg-indigo-900/20 text-indigo-400 text-sm p-3 rounded-lg border border-indigo-500/30 flex items-start gap-2 animate-fade-in shadow-sm">
                <span className="text-lg">🤖</span>
                <p className="leading-snug">{state.currentDayPlan.aiReasoning}</p>
              </div>
            )}

            {!state.currentDayPlan?.tasks.length && (
              <div className="text-center py-12 text-slate-500">
                <p>No tasks scheduled.</p>
                <Button className="mt-4 mx-auto" onClick={() => setShowRecalibrateMenu(true)}>Generate Plan</Button>
              </div>
            )}

            {/* Tasks List */}
            <div 
                className="space-y-0"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, null, 'PLAN')} // Catch drops at the end of the list
            >
              {state.currentDayPlan?.tasks.map((task, idx) => {
                const { isBlocked, blockers } = getTaskBlockage(task);
                const isDraggable = task.status !== TaskStatus.COMPLETED;
                
                return (
                <div 
                    key={task.id} 
                    className={`relative pl-8 group animate-slide-up ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}`} 
                    style={{ animationDelay: `${idx * 50}ms` }}
                    draggable={isDraggable}
                    onDragStart={(e) => handleDragStart(e, task.id, 'PLAN')}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, task.id, 'PLAN')}
                >
                   <div className={`absolute left-0 top-1.5 h-6 w-6 rounded-full border-2 flex items-center justify-center z-10 transition-colors
                      ${task.status === TaskStatus.COMPLETED ? 'bg-slate-900 border-emerald-500 text-emerald-500' : 
                        task.status === TaskStatus.SKIPPED ? 'bg-slate-900 border-slate-700 text-slate-600' :
                        task.type === 'RECOVERY' ? 'bg-orange-900/50 border-orange-500 text-orange-500' : 
                        isBlocked ? 'bg-slate-900 border-slate-700 text-slate-500' :
                        'bg-slate-900 border-indigo-500 text-transparent'}`}
                   >
                      {task.status === TaskStatus.COMPLETED ? (
                         <svg className="w-3 h-3 animate-pop" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/></svg>
                      ) : task.type === 'RECOVERY' ? (
                         <span className="text-[10px] font-bold">R</span>
                      ) : isBlocked ? (
                         <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                      ) : null}
                   </div>
                   {idx !== state.currentDayPlan!.tasks.length - 1 && (
                      <div className="absolute left-[11px] top-8 bottom-[-24px] w-0.5 bg-slate-800 group-last:hidden"></div>
                   )}

                   <div className={`p-4 rounded-xl border transition-all relative mb-6 ${
                     task.status === TaskStatus.PENDING 
                       ? (task.type === 'RECOVERY' ? 'bg-orange-900/10 border-orange-500/50 shadow-md shadow-orange-900/10' :
                          isBlocked ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-900 border-slate-700 shadow-sm hover:border-slate-600') 
                       : 'bg-slate-900 border-slate-800 opacity-60'
                   }`}>
                      {/* Blocked Tooltip */}
                      {isBlocked && (
                          <div className="absolute top-2 right-12 z-20">
                             <div className="group/tooltip relative">
                                <span className="text-xs font-bold text-amber-500 bg-amber-900/20 px-2 py-1 rounded border border-amber-900/50 cursor-help">Locked</span>
                                <div className="absolute bottom-full mb-2 right-0 w-48 bg-black border border-slate-700 p-2 rounded text-xs text-slate-300 hidden group-hover/tooltip:block shadow-xl">
                                  <p className="font-bold text-slate-200 mb-1">Requires:</p>
                                  <ul className="list-disc pl-3 space-y-0.5">
                                     {blockers.map(b => <li key={b.id}>{b.title}</li>)}
                                  </ul>
                                </div>
                             </div>
                          </div>
                      )}

                      {/* Dependency Edit Button */}
                      {task.status === TaskStatus.PENDING && (
                          <button 
                              onClick={() => setEditingDependencyId(task.id)}
                              className="absolute top-3 right-3 p-1.5 text-slate-600 hover:text-indigo-400 hover:bg-slate-800 rounded transition-colors"
                              title="Edit Dependencies"
                          >
                             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                          </button>
                      )}

                      <div className="flex justify-between items-start mb-2 pr-8">
                        <div className="flex gap-2">
                          <span className={`text-xs font-bold px-2 py-1 rounded ${
                            task.type === 'CORE' ? 'bg-indigo-900/40 text-indigo-300' :
                            task.type === 'REVIEW' ? 'bg-amber-900/40 text-amber-300' :
                            task.type === 'RECOVERY' ? 'bg-orange-900/40 text-orange-300' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {task.type}
                          </span>
                           <span className="text-xs font-medium px-2 py-1 rounded bg-slate-800 text-slate-400">
                            {task.subject}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">{task.durationMinutes} min</span>
                      </div>
                      
                      <h3 className={`font-semibold text-slate-200 mb-1 ${task.status !== TaskStatus.PENDING && 'line-through text-slate-500'} ${isBlocked && 'opacity-50'}`}>
                        {task.title}
                      </h3>
                      
                      <div className="mb-4">
                        <p className={`text-sm text-slate-400 transition-all ${isBlocked ? 'opacity-50' : ''} ${expandedTaskIds.has(task.id) ? '' : 'line-clamp-2'}`}>
                           {task.description}
                        </p>
                        {task.description && task.description.length > 80 && (
                           <button 
                             onClick={(e) => { e.stopPropagation(); toggleTaskExpansion(task.id); }}
                             className="text-[10px] font-bold text-slate-500 hover:text-indigo-400 mt-1 uppercase tracking-wider flex items-center gap-1"
                           >
                              {expandedTaskIds.has(task.id) ? 'Show Less' : 'Show More'}
                              <svg className={`w-3 h-3 transition-transform ${expandedTaskIds.has(task.id) ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                           </button>
                        )}
                      </div>

                      {task.status === TaskStatus.PENDING && (
                        <div className="flex gap-2">
                          <Button 
                              variant={task.type === 'RECOVERY' ? 'danger' : 'primary'}
                              className="flex-1 text-sm py-1.5" 
                              onClick={() => onStartTask(task.id)}
                              disabled={isBlocked}
                              title={isBlocked ? "Complete prerequisites first" : ""}
                          >
                             {isBlocked ? 'Locked' : task.type === 'RECOVERY' ? 'Start Recovery' : 'Start'}
                          </Button>
                          <button onClick={(e) => handleTaskAction(task.id, 'COMPLETE', e)} className="px-3 py-1.5 text-sm font-medium text-emerald-400 bg-emerald-900/20 rounded-lg border border-emerald-900/50 hover:bg-emerald-900/40 transition-colors">Done</button>
                          <button onClick={(e) => handleTaskAction(task.id, 'SKIP', e)} className="px-3 py-1.5 text-sm font-medium text-slate-400 bg-slate-800 rounded-lg border border-slate-700 hover:bg-slate-700 transition-colors">Skip</button>
                        </div>
                      )}

                      {task.status === TaskStatus.COMPLETED && (
                         <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between animate-fade-in">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Confidence Level</span>
                            <div className="flex gap-1">
                               {([
                                 { val: 1, label: 'Low' }, 
                                 { val: 2, label: 'Med' }, 
                                 { val: 3, label: 'High' }, 
                                 { val: 5, label: 'Mastery' }
                               ]).map((opt) => (
                                  <button
                                     key={opt.val}
                                     onClick={() => handleUpdateConfidence(task.id, opt.val)}
                                     className={`px-2 py-1 text-[10px] font-bold uppercase rounded border transition-all ${
                                        task.confidence === opt.val
                                        ? 'bg-indigo-600 text-white border-indigo-500' 
                                        : 'bg-slate-800 text-slate-500 border-slate-700 hover:bg-slate-700 hover:text-slate-300'
                                     }`}
                                  >
                                     {opt.label}
                                  </button>
                               ))}
                            </div>
                         </div>
                      )}
                   </div>
                </div>
              )})}
            </div>

            {/* Backlog Section for DnD */}
            <div className="border-t border-slate-800 pt-6">
                <button 
                  onClick={() => setShowBacklog(!showBacklog)}
                  className="flex items-center gap-2 text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 hover:text-slate-300"
                >
                  <svg className={`w-4 h-4 transition-transform ${showBacklog ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                  Backlog / Later ({state.backlog.length})
                </button>
                
                {(showBacklog || draggedTaskId) && (
                   <div 
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, null, 'BACKLOG')}
                      className={`min-h-[100px] rounded-xl p-4 transition-colors border-2 border-dashed ${
                        draggedTaskId ? 'bg-slate-900 border-indigo-500/50' : 'bg-slate-900/30 border-slate-800'
                      }`}
                   >
                      {state.backlog.length === 0 && (
                          <p className="text-slate-500 text-sm text-center py-8">
                             Drag tasks here to snooze them for later.
                          </p>
                      )}
                      {state.backlog.map(task => (
                          <div 
                              key={task.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, task.id, 'BACKLOG')}
                              className="p-3 mb-2 bg-slate-800 rounded-lg border border-slate-700 hover:border-slate-600 cursor-move flex justify-between items-center group"
                          >
                              <div>
                                <span className="text-sm font-medium text-slate-300 block">{task.title}</span>
                                <span className="text-xs text-slate-500">{task.subject}</span>
                              </div>
                              <span className="text-xs text-slate-500 group-hover:text-indigo-400 transition-colors">Drag to Plan</span>
                          </div>
                      ))}
                   </div>
                )}
            </div>
          </div>
        )}

        {activeTab === 'ROADMAP' && (
           <div className="space-y-6 pb-20 animate-fade-in">
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 border border-indigo-500/30 rounded-2xl p-6">
                 <h2 className="text-2xl font-bold text-white mb-2">My Journey</h2>
                 <p className="text-indigo-200 text-sm">Your adaptive path to mastering <span className="text-white font-semibold">{state.userProfile?.mainGoal}</span>.</p>
              </div>

              <div className="space-y-4">
                 {Object.entries(roadmapByWeek).map(([week, items]) => {
                    const isLocked = items.every(i => i.status === 'LOCKED');
                    const isDone = items.every(i => i.status === 'DONE');
                    const isActive = !isLocked && !isDone;

                    return (
                        <div key={week} className={`border rounded-xl transition-all ${
                            isActive ? 'bg-slate-900 border-indigo-500/50 shadow-lg shadow-indigo-900/10' : 
                            isDone ? 'bg-slate-900/50 border-emerald-900/50' :
                            'bg-slate-950 border-slate-800 opacity-60'
                        }`}>
                            <div className="p-4 border-b border-slate-800/50 flex justify-between items-center bg-slate-900/50 rounded-t-xl">
                                <h3 className={`font-bold ${isActive ? 'text-indigo-400' : isDone ? 'text-emerald-400' : 'text-slate-500'}`}>
                                    Week {week}
                                </h3>
                                <div className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-500">
                                    {isActive ? 'In Progress' : isDone ? 'Completed' : 'Locked'}
                                </div>
                            </div>
                            <div className="p-4 space-y-3">
                                {items.map(item => (
                                    <div key={item.id} className="flex gap-4">
                                        <div className="flex flex-col items-center gap-1 min-w-[32px]">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                                                isActive ? 'bg-indigo-900/20 border-indigo-500 text-indigo-300' :
                                                'bg-slate-800 border-slate-700 text-slate-600'
                                            }`}>
                                                {item.week}
                                            </div>
                                            <div className="w-0.5 flex-1 bg-slate-800 last:hidden"></div>
                                        </div>
                                        <div className="pb-4">
                                            <h4 className="font-semibold text-slate-200 text-sm">{item.subject}</h4>
                                            <p className="text-xs text-slate-400 font-medium mb-1">{item.topic}</p>
                                            <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                 })}
                 {state.roadmap.length === 0 && (
                     <div className="text-center py-12">
                        <p className="text-slate-500">No roadmap generated yet.</p>
                     </div>
                 )}
              </div>
           </div>
        )}

        {activeTab === 'RESOURCES' && (
          <div className="space-y-6 animate-fade-in">
             <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 text-white p-6 rounded-2xl relative overflow-hidden shadow-lg border border-indigo-700/50">
                <div className="relative z-10">
                   <h2 className="text-lg font-bold mb-2 text-indigo-100">Research Assistant</h2>
                   <p className="text-indigo-300 text-sm mb-4">Deep dive into &quot;{resourceTopic}&quot; with AI.</p>
                   <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="inline-block bg-white text-indigo-900 px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-50 transition-colors">
                      Open Gemini Studio ↗
                   </a>
                </div>
                <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4">
                   <svg width="200" height="200" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                </div>
             </div>

             <div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">AI Tools</h3>
                <div className="grid gap-3">
                  <ResourceLink
                    title="Google NotebookLM"
                    subtitle="Turn notes into Audio Overviews"
                    icon={<span className="text-lg">🎙️</span>}
                    onClick={() => setShowNotebookGuide(true)}
                  />
                </div>
             </div>

             <div>
               <div className="flex justify-between items-center mb-3">
                 <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Materials & Search</h3>
                 {availableSubjects.length > 0 && (
                     <select 
                       className="text-xs border border-slate-700 rounded p-1 bg-slate-800 text-slate-300 outline-none focus:border-indigo-500"
                       value={resourceSubjectFilter}
                       onChange={(e) => setResourceSubjectFilter(e.target.value)}
                     >
                       <option value="ALL">Auto (Context Aware)</option>
                       {availableSubjects.map(s => <option key={s} value={s}>{s}</option>)}
                     </select>
                  )}
               </div>

                {/* AI Recommendations */}
                <div className="mb-6">
                   {!hasKey ? (
                      <p className="text-xs text-slate-400 mb-4">AI recommendations are optional. Add your Gemini key in Settings to see them.</p>
                   ) : aiResourcesError ? (
                      <p role="alert" className="text-xs text-rose-400 bg-rose-900/20 border border-rose-900/50 rounded p-2 mb-4">{aiResourcesError}</p>
                   ) : loadingAiResources ? (
                      <div className="space-y-3 animate-pulse mb-4">
                         <div className="h-24 bg-slate-800 rounded-xl border border-slate-700"></div>
                         <div className="h-24 bg-slate-800 rounded-xl border border-slate-700"></div>
                      </div>
                   ) : aiResources.length > 0 ? (
                      <div className="space-y-3 mb-6">
                         <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                           <span>✨</span> AI Recommended for {specificSubject || 'you'}
                         </h4>
                         {aiResources.map((res, i) => (
                            <div key={i} className="p-4 bg-slate-800 rounded-xl border border-slate-700 hover:border-indigo-500/50 transition-all">
                               <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center gap-2">
                                     <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase border ${
                                        res.type === 'VIDEO' ? 'bg-rose-900/20 text-rose-400 border-rose-900/30' :
                                        res.type === 'DOCS' ? 'bg-blue-900/20 text-blue-400 border-blue-900/30' :
                                        'bg-emerald-900/20 text-emerald-400 border-emerald-900/30'
                                     }`}>
                                       {res.type}
                                     </span>
                                     <h4 className="font-semibold text-slate-200 text-sm">{res.title}</h4>
                                  </div>
                               </div>
                               <p className="text-xs text-slate-400 mb-3">{res.summary}</p>
                               <a 
                                  href={res.url || `https://www.google.com/search?q=${encodeURIComponent(res.title + " " + (specificSubject || defaultTopic))}`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                               >
                                  Open Resource <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                               </a>
                            </div>
                         ))}
                      </div>
                   ) : null}
                </div>
                
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Web Search Tools</h4>
                <div className="grid gap-3">
                   <ResourceLink 
                      title="YouTube Playlist" 
                      subtitle={`Top videos for ${resourceTopic}`}
                      icon={<svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>}
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(resourceTopic + " playlist")}&sp=CAI%253D`}
                   />
                   <ResourceLink 
                      title="Internet Archive" 
                      subtitle={`Books on ${specificSubject || "this topic"}`}
                      icon={<span className="text-lg">🏛️</span>}
                      href={`https://archive.org/search.php?query=${encodeURIComponent(resourceTopic)}`}
                   />
                   <ResourceLink 
                      title="Learn Anything" 
                      subtitle="Interactive Mindmaps"
                      icon={<span className="text-lg">🧠</span>}
                      href={`https://learn-anything.xyz/${encodeURIComponent(resourceTopic)}`}
                   />
                   <ResourceLink 
                      title="Google Scholar" 
                      subtitle="Academic papers"
                      icon={<span className="text-lg">🎓</span>}
                      href={`https://scholar.google.com/scholar?q=${encodeURIComponent(resourceTopic)}`}
                   />
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Floating Action Button for Recalibration - Only in Plan View */}
      {activeTab === 'PLAN' && (
        <div className="p-4 border-t border-slate-800 bg-slate-900 sticky bottom-[calc(var(--bottom-nav-h,0px)+env(safe-area-inset-bottom))] z-30">
           {showRecalibrateMenu ? (
             <div className="space-y-4 animate-slide-up">
                <div className="flex justify-between items-center">
                   <h3 className="font-semibold text-slate-200">Recalibrate Plan</h3>
                   <button onClick={() => setShowRecalibrateMenu(false)} className="text-slate-500 hover:text-slate-300">✕</button>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Current Energy Level</label>
                  <div className="flex gap-2">
                    {(['LOW', 'MEDIUM', 'HIGH'] as const).map(level => (
                      <button 
                        key={level}
                        onClick={() => setEnergyLevel(level)}
                        className={`flex-1 py-2 text-sm rounded-lg border font-medium ${
                          energyLevel === level 
                          ? 'bg-indigo-600 text-white border-indigo-600' 
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-2">
                    <Button 
                      variant="primary" 
                      className="w-full" 
                      onClick={() => handleRecalibrate('NORMAL')}
                      disabled={isRecalibrating || !hasKey}
                    >
                      {isRecalibrating ? (
                          <>
                             <svg className="animate-spin h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                             {recalibrationMessage}
                          </>
                      ) : '✨ Absorb Shock & Recalibrate'}
                    </Button>
                    {!hasKey && (
                      <p className="text-[11px] text-slate-400 text-center">Needs your Gemini key. Add it in Settings. Simplify Mode below works without one.</p>
                    )}
                    <button 
                      onClick={handleSimplify}
                      disabled={isRecalibrating}
                      className="w-full py-2 text-sm font-medium text-amber-500 bg-amber-900/10 border border-amber-500/20 rounded-lg hover:bg-amber-900/20 hover:border-amber-500/40 transition-all flex items-center justify-center gap-2"
                    >
                      {isRecalibrating ? 'Processing...' : (
                          <><span>🧘</span> I&apos;m Overwhelmed (Simplify Mode)</>
                      )}
                    </button>
                </div>
             </div>
           ) : (
             <div className="flex gap-2">
                <Button variant="secondary" className="w-full border-dashed border-slate-700" onClick={() => setShowRecalibrateMenu(true)}>
                  Wait, I&apos;m behind! (Recalibrate)
                </Button>
                {state.currentDayPlan?.tasks && state.currentDayPlan.tasks.length > 0 && (
                    <Button 
                        onClick={() => setShowReflection(true)}
                        className="bg-indigo-900/30 text-indigo-300 border-indigo-500/30 hover:bg-indigo-900/50 whitespace-nowrap"
                    >
                        🌙 End Day
                    </Button>
                )}
             </div>
           )}
        </div>
      )}
    </div>
  );
};

const ResourceLink = ({ title, subtitle, icon, href, onClick }: { title: string, subtitle: string, icon: React.ReactNode, href?: string, onClick?: () => void }) => {
  const content = (
    <>
    <div className="h-10 w-10 bg-slate-800 rounded-full flex items-center justify-center group-hover:bg-indigo-900/50 transition-colors shrink-0 border border-slate-700 group-hover:border-indigo-500/30">
      {icon}
    </div>
    <div className="flex-1 text-left">
      <h4 className="font-semibold text-slate-200 group-hover:text-slate-100 transition-colors">{title}</h4>
      <p className="text-xs text-slate-500 group-hover:text-slate-400 transition-colors">{subtitle}</p>
    </div>
    <div className="text-slate-600 group-hover:text-indigo-400">
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
    </div>
    </>
  );

  const className = "flex items-center gap-4 p-4 bg-slate-900 border border-slate-700 rounded-xl hover:border-indigo-500/50 hover:shadow-md transition-all group cursor-pointer w-full hover:bg-slate-800";

  if (href) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>;
  }
  return <button onClick={onClick} className={className}>{content}</button>;
};
