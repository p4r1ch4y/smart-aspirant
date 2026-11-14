
import React, { useState } from 'react';
import { UserProfile, Course, RoadmapItem } from '@/types/tracker';
import { Button } from '@/components/tracker/Button';
import { generateInitialRoadmap, analyzeCourseContent } from '@/services/geminiService';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  onComplete: (profile: UserProfile, roadmap: RoadmapItem[]) => void;
}

export const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  
  // New Course Input State
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseUrl, setNewCourseUrl] = useState('');
  const [newCourseContext, setNewCourseContext] = useState('');
  const [analyzingCourse, setAnalyzingCourse] = useState(false);
  
  const [form, setForm] = useState<UserProfile>({
    name: '',
    mainGoal: '',
    courses: [],
    syllabus: '',
    availabilityHours: 2,
    experienceLevel: 'BEGINNER',
    xp: 0,
    streak: 0,
    customHabits: []
  });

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
            console.error("Analysis skipped due to error");
        }
    }

    setForm(prev => ({ ...prev, courses: [...prev.courses, course] }));
    setNewCourseName('');
    setNewCourseUrl('');
    setNewCourseContext('');
    setIsAddingCourse(false);
    setAnalyzingCourse(false);
  };

  const removeCourse = (id: string) => {
    setForm(prev => ({ ...prev, courses: prev.courses.filter(c => c.id !== id) }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const roadmap = await generateInitialRoadmap(form);
      const formattedRoadmap = roadmap.map((item, idx): RoadmapItem => ({
        ...item,
        id: `week-${idx}`,
        status: idx === 0 ? 'ACTIVE' : 'LOCKED'
      }));
      onComplete(form, formattedRoadmap);
    } catch (e) {
      alert("Failed to generate plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-8 justify-center max-w-lg mx-auto w-full">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-slate-100 mb-2">Adaptive Planner</h1>
        <p className="text-slate-400">The schedule that forgives you when life happens.</p>
      </div>

      {step === 1 && (
        <div className="space-y-6 animate-fade-in">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">What&apos;s your name?</label>
            <input 
              type="text" 
              className="w-full p-3 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
              placeholder="e.g. Alex"
              value={form.name}
              onChange={e => setForm({...form, name: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">What is your main learning goal?</label>
            <input 
              type="text" 
              className="w-full p-3 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-slate-500"
              placeholder="e.g. Master React, Pass Bar Exam, Learn Spanish"
              value={form.mainGoal}
              onChange={e => setForm({...form, mainGoal: e.target.value})}
            />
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
                                <p className="text-[10px] text-indigo-300 mt-1 line-clamp-1">✨ {course.relevanceToGoal}</p>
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
              onChange={e => setForm({...form, syllabus: e.target.value})}
            />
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
              min="1" max="12"
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
              value={form.availabilityHours}
              onChange={e => setForm({...form, availabilityHours: parseInt(e.target.value)})}
            />
            <div className="text-right text-indigo-400 font-bold mt-1">{form.availabilityHours} hours</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">Current Experience Level?</label>
            <div className="grid grid-cols-3 gap-3">
              {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => setForm({...form, experienceLevel: level})}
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
          <button onClick={() => setStep(3)} className="w-full text-slate-500 text-sm mt-2 hover:text-slate-300">Back</button>
        </div>
      )}
    </div>
  );
};
