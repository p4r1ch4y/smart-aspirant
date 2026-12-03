
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { UserProfile, Course, RoadmapItem, Task, ExamTarget } from '@/types/tracker';
import { Button } from '@/components/tracker/Button';
import { AiKeyTestModal } from '@/components/settings/AiKeyTestModal';
import { Chip, useToast } from '@/design-kit/ui';
import { generateInitialRoadmap, analyzeCourseContent, aiErrorMessage } from '@/services/geminiService';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { createCustomExam, getSetting, hasIndexedDb, setActiveTargetId, setSetting, syncRoadmapToCustomPack, useActiveTarget, useExamPack, useSetting, useTargets } from '@/db';
import type { Target } from '@/db/types';
import { plannerDefaults } from '@/domain/planner/profileBridge';
import { buildStarterRoadmap, firstDayTasks, planWeeks } from '@/domain/planner/starterPlan';
import { toLocalDateKey } from '@/utils/date';
import { v4 as uuidv4 } from 'uuid';

/** Extra data handed back with the plan so the page can seed day 1 and the countdown. */
export interface OnboardingMeta {
  dayOneTasks: Task[];
  examTarget?: ExamTarget;
}

interface Props {
  onComplete: (profile: UserProfile, roadmap: RoadmapItem[], meta?: OnboardingMeta) => void;
}

const STARTER_NOTE = 'Starter plan built from the official syllabus. Add your Gemini key in Settings for an AI-tuned plan.';
const BASIC_NOTE = 'Basic starter plan built. Add your Gemini key in Settings for an AI-tuned plan.';

function TargetChip({ target, selected, onPick }: { target: Target; selected: boolean; onPick: () => void }) {
  const pack = useExamPack(target.examId);
  return (
    <Chip selected={selected} onClick={onPick}>{pack?.shortName ?? target.examId}</Chip>
  );
}

const Suggested: React.FC<{ show: boolean; text?: string }> = ({ show, text = 'Suggested from your exam' }) =>
  show ? <p className="text-xs text-indigo-400 mt-1">{text}</p> : null;

export const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const { hasKey } = useGeminiKey();
  const toast = useToast();
  const [todayKey] = useState(() => toLocalDateKey());

  // The user's exams (from the first-run flow) drive the suggestions.
  const targets = useTargets();
  const { target: activeTarget } = useActiveTarget();
  const savedName = useSetting<string>('profile.name', '') ?? '';
  const [pickedId, setPickedId] = useState<string | null>(null);
  const selected = targets?.find(t => t.id === pickedId)
    ?? targets?.find(t => t.id === activeTarget?.id)
    ?? targets?.[0]
    ?? null;
  const pack = useExamPack(selected?.examId);
  const defaults = useMemo(
    () => (selected && pack !== undefined ? plannerDefaults({ name: savedName, target: selected, pack, todayKey }) : null),
    [selected, pack, savedName, todayKey],
  );
  const noTargets = targets !== undefined && targets.length === 0;

  // New Course Input State
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseUrl, setNewCourseUrl] = useState('');
  const [newCourseContext, setNewCourseContext] = useState('');
  const [analyzingCourse, setAnalyzingCourse] = useState(false);

  // Only what the user typed is stored; everything else shows the suggestion.
  const [edits, setEdits] = useState<Partial<UserProfile>>({});
  const form: UserProfile = {
    name: savedName,
    mainGoal: defaults?.mainGoal ?? '',
    courses: [],
    syllabus: defaults?.syllabus ?? '',
    availabilityHours: defaults?.availabilityHours ?? 2,
    experienceLevel: 'BEGINNER',
    xp: 0,
    streak: 0,
    customHabits: [],
    ...edits,
  };
  const patch = (changes: Partial<UserProfile>) => setEdits(prev => ({ ...prev, ...changes }));
  const suggestedGoal = Boolean(defaults) && edits.mainGoal === undefined;
  const suggestedSyllabus = Boolean(defaults?.syllabus) && edits.syllabus === undefined;
  const suggestedHours = Boolean(defaults) && edits.availabilityHours === undefined;

  const pickTarget = (id: string) => {
    setPickedId(id);
    // Goal, syllabus and hours follow the exam again; name, courses and level stay.
    setEdits(prev => {
      const next = { ...prev };
      delete next.mainGoal;
      delete next.syllabus;
      delete next.availabilityHours;
      return next;
    });
  };

  const handleAddCourse = async () => {
    if (!newCourseName.trim()) return;
    
    setAnalyzingCourse(true);
    let course: Course = {
        id: uuidv4(),
        name: newCourseName,
        contextUrl: newCourseUrl,
        rawContext: newCourseContext
    };

    // If context is provided, analyze it immediately
    if (newCourseContext && form.mainGoal) {
        try {
            const analysis = await analyzeCourseContent(newCourseName, newCourseContext, form.mainGoal);
            course = { ...course, ...analysis };
        } catch (e) {
            // The course is still added, just without AI analysis; say so.
            toast.show(`${aiErrorMessage(e)} The course was added without AI analysis.`, 'danger');
        }
    }

    setEdits(prev => ({ ...prev, courses: [...(prev.courses ?? []), course] }));
    setNewCourseName('');
    setNewCourseUrl('');
    setNewCourseContext('');
    setIsAddingCourse(false);
    setAnalyzingCourse(false);
  };

  const removeCourse = (id: string) => {
    setEdits(prev => ({ ...prev, courses: (prev.courses ?? []).filter(c => c.id !== id) }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const examDateKey = defaults?.examDateKey ?? null;
      const hours = form.availabilityHours;
      let roadmap: RoadmapItem[] | null = null;
      let aiFailure: string | null = null;
      let fromAi = false;

      if (hasKey) {
        try {
          const generated = await generateInitialRoadmap(form, { examDateKey, weeks: planWeeks(todayKey, examDateKey) });
          roadmap = generated.map((item, idx): RoadmapItem => ({
            ...item,
            id: `week-${idx}`,
            status: idx === 0 ? 'ACTIVE' : 'LOCKED'
          }));
          fromAi = true;
        } catch (e) {
          // Shown below with the starter-plan notice; never echoes SDK text.
          aiFailure = aiErrorMessage(e);
        }
      }
      if (!roadmap) {
        roadmap = buildStarterRoadmap({ pack: pack ?? null, stageId: defaults?.stageId, startKey: todayKey, examDateKey, hoursPerDay: hours });
        toast.show(aiFailure ? `${aiFailure} Using the starter plan instead.` : (pack ? STARTER_NOTE : BASIC_NOTE), aiFailure ? 'danger' : 'info');
      }

      // Keep the profile name in one place: fill it in only when it is still empty.
      const typedName = form.name.trim();
      if (typedName && !savedName.trim() && hasIndexedDb()) {
        try {
          if (!(await getSetting<string>('profile.name', '')).trim()) await setSetting('profile.name', typedName);
        } catch (e) {
          console.error('Could not save profile name', e);
        }
      }

      // Keep Syllabus, Roadmap, Today, and Focus populated for custom or planner-only goals.
      // The starter plan is only a placeholder for an empty pack, so never import it as a syllabus.
      if (fromAi && hasIndexedDb() && roadmap.length > 0) {
        try {
          if (selected && selected.examId.startsWith('custom-')) {
            await syncRoadmapToCustomPack(selected.examId, roadmap);
          } else if (noTargets && form.mainGoal.trim()) {
            const { pack: createdPack, target: createdTarget } = await createCustomExam({
              name: form.mainGoal.trim(),
              date: examDateKey,
            });
            await syncRoadmapToCustomPack(createdPack.id, roadmap);
            await setActiveTargetId(createdTarget.id);
          }
        } catch (e) {
          console.error('Could not sync planner roadmap to exam syllabus', e);
        }
      }

      onComplete(form, roadmap, {
        dayOneTasks: firstDayTasks(roadmap, hours),
        examTarget: examDateKey && selected ? { name: pack?.shortName ?? selected.examId, date: examDateKey } : undefined,
      });
    } catch (e) {
      console.error(e);
      toast.show('Failed to generate plan. Please try again.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-8 justify-center max-w-lg mx-auto w-full">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-slate-100 mb-2">Adaptive Planner</h2>
        <p className="text-slate-400">The schedule that forgives you when life happens.</p>
      </div>

      {step === 1 && (
        <div className="space-y-6 animate-fade-in">
          {targets && targets.length > 0 && (
            <div>
              <p className="block text-sm font-medium text-slate-300 mb-1">Plan for which exam?</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Exam to plan for">
                {targets.map(t => (
                  <TargetChip key={t.id} target={t} selected={t.id === selected?.id} onPick={() => pickTarget(t.id)} />
                ))}
              </div>
            </div>
          )}
          {noTargets && (
            <p className="text-sm text-slate-400">
              Tip: <Link href="/welcome" className="inline-flex min-h-11 items-center text-indigo-400 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400">pick your exams first</Link> and we will fill in the goal, syllabus and hours for you.
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">What&apos;s your name?</label>
            <input 
              type="text" 
              className="w-full p-3 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
              placeholder="e.g. Alex"
              value={form.name}
              onChange={e => patch({ name: e.target.value })}
            />
            <Suggested show={Boolean(savedName) && edits.name === undefined} text="From your profile" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">What is your main learning goal?</label>
            <input 
              type="text" 
              className="w-full p-3 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
              placeholder="e.g. Master React, Pass Bar Exam, Learn Spanish"
              value={form.mainGoal}
              onChange={e => patch({ mainGoal: e.target.value })}
            />
            <Suggested show={suggestedGoal} />
          </div>
          <Button 
            className="w-full" 
            disabled={!form.name || !form.mainGoal}
            onClick={() => setStep(2)}
          >
            Next
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <div className="flex justify-between items-end mb-2">
                <label className="block text-sm font-medium text-slate-300">Active Courses / Cohorts</label>
                {!isAddingCourse && (
                    <button onClick={() => setIsAddingCourse(true)} className="text-xs text-indigo-400 font-bold hover:text-indigo-300">+ Add New</button>
                )}
            </div>
            <p className="text-xs text-slate-400 mb-3">Add cohorts, university classes, or bootcamps you are attending.</p>
            
            {isAddingCourse && (
                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 mb-4 space-y-3 animate-slide-up shadow-xl">
                    <input 
                        type="text"
                        className="w-full p-2 bg-slate-800 border border-slate-700 text-white rounded focus:ring-1 focus:ring-indigo-500 outline-none text-sm"
                        placeholder="Course Name (e.g. DSA Cohort 3.0)"
                        value={newCourseName}
                        onChange={e => setNewCourseName(e.target.value)}
                    />
                    <input 
                        type="text"
                        className="w-full p-2 bg-slate-800 border border-slate-700 text-white rounded focus:ring-1 focus:ring-indigo-500 outline-none text-sm"
                        placeholder="Course URL (Optional)"
                        value={newCourseUrl}
                        onChange={e => setNewCourseUrl(e.target.value)}
                    />
                    <textarea 
                        className="w-full p-2 h-20 bg-slate-800 border border-slate-700 text-white rounded focus:ring-1 focus:ring-indigo-500 outline-none text-sm resize-none placeholder-slate-500"
                        placeholder="Paste syllabus, schedule, or brochure text here. AI will analyze this to optimize your planner."
                        value={newCourseContext}
                        onChange={e => setNewCourseContext(e.target.value)}
                    />
                    <div className="flex gap-2 pt-2">
                        <Button variant="secondary" onClick={() => setIsAddingCourse(false)} className="flex-1 text-xs">Cancel</Button>
                        <Button onClick={handleAddCourse} disabled={!newCourseName} isLoading={analyzingCourse} className="flex-1 text-xs">
                            {analyzingCourse ? 'Analyzing...' : 'Save Course'}
                        </Button>
                    </div>
                </div>
            )}

            <div className="space-y-2">
               {form.courses.length === 0 && !isAddingCourse && (
                   <div onClick={() => setIsAddingCourse(true)} className="p-4 border-2 border-dashed border-slate-800 rounded-xl text-center cursor-pointer hover:border-slate-700 transition-colors">
                        <p className="text-xs text-slate-500 italic">No courses added yet. Tap to add one.</p>
                   </div>
               )}
               {form.courses.map(course => (
                 <div key={course.id} className="bg-slate-900 p-3 rounded-lg border border-slate-800">
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-sm font-bold text-slate-200 block">{course.name}</span>
                            {course.relevanceToGoal && (
                                <p className="text-[10px] text-indigo-300 mt-1 line-clamp-1">{course.relevanceToGoal}</p>
                            )}
                        </div>
                        <button onClick={() => removeCourse(course.id)} className="text-slate-500 hover:text-rose-400">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                 </div>
               ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(1)}>Back</Button>
            <Button className="flex-1" onClick={() => setStep(3)}>Next</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">General Syllabus (Optional)</label>
            <p className="text-xs text-slate-400 mb-2">If you have a general exam syllabus not covered by specific courses, paste it here.</p>
            <textarea
              className="w-full h-40 p-3 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm placeholder-slate-500"
              placeholder="e.g. 
- Unit 1: Introduction
- Unit 2: Advanced Logic
- Exam Date: Dec 15"
              value={form.syllabus}
              onChange={e => patch({ syllabus: e.target.value })}
            />
            <Suggested show={suggestedSyllabus} text="Suggested from your exam (official syllabus)" />
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setStep(2)}>Back</Button>
            <Button className="flex-1" onClick={() => setStep(4)}>Next</Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6 animate-fade-in">
           <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Hours available per day?</label>
            <input 
              type="range" 
              min="1" max="14" step="0.5"
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              value={form.availabilityHours}
              onChange={e => patch({ availabilityHours: parseFloat(e.target.value) })}
            />
            <div className="text-right text-indigo-400 font-bold mt-1">{form.availabilityHours} hours</div>
            <Suggested show={suggestedHours} />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">Current Experience Level?</label>
            <div className="grid grid-cols-3 gap-3">
              {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => patch({ experienceLevel: level })}
                  className={`p-3 rounded-lg text-sm font-medium border transition-colors ${
                    form.experienceLevel === level 
                      ? 'bg-indigo-900/30 border-indigo-500 text-indigo-400' 
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <Button 
            className="w-full" 
            onClick={handleSubmit}
            isLoading={loading}
          >
            Generate My Plan
          </Button>
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-xs text-slate-400">
              {hasKey
                ? 'Gemini AI key is active and will personalize your weekly roadmap.'
                : 'No Gemini key set, so a starter plan is built from the official syllabus.'}
            </p>
            <button
              type="button"
              onClick={() => setTestModalOpen(true)}
              className="text-xs font-semibold text-indigo-400 underline hover:text-indigo-300"
            >
              {hasKey ? 'Test AI key' : 'Add & test Gemini API key'}
            </button>
          </div>
          <button onClick={() => setStep(3)} className="w-full text-slate-500 text-sm mt-2 hover:text-slate-300">Back</button>
        </div>
      )}
      <AiKeyTestModal open={testModalOpen} onClose={() => setTestModalOpen(false)} />
    </div>
  );
};
