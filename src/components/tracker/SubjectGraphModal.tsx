import React, { useMemo } from 'react';
import { DayPlan, TaskStatus } from '@/types/tracker';
import { HabitGrid } from './HabitGrid';

interface Props {
  subject: string;
  history: DayPlan[];
  currentPlan: DayPlan | null;
  onClose: () => void;
}

export const SubjectGraphModal: React.FC<Props> = ({ subject, history, currentPlan, onClose }) => {
  const allDays = useMemo(() => [...history, ...(currentPlan ? [currentPlan] : [])], [history, currentPlan]);

  // Calculate subject specific density
  const gridData = useMemo(() => {
    const data: Record<string, number> = {};
    allDays.forEach(day => {
        const subjectTasks = day.tasks.filter(t => t.subject === subject);
        if (subjectTasks.length === 0) {
            data[day.id] = 0;
            return;
        }
        const completed = subjectTasks.filter(t => t.status === TaskStatus.COMPLETED).length;
        // Normalize: if you did ANY subject task, mark it active. 
        // If you did all, mark it strong.
        const ratio = completed / subjectTasks.length;
        data[day.id] = ratio; 
    });
    return data;
  }, [allDays, subject]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm" onClick={onClose}>
       <div className="bg-slate-900 rounded-xl shadow-2xl border border-slate-800 p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
          <div className="flex justify-between items-center mb-6">
             <div>
                <h3 className="text-lg font-bold text-slate-100">{subject} History</h3>
                <p className="text-xs text-slate-400">Contribution graph for this subject</p>
             </div>
             <button onClick={onClose} className="text-slate-500 hover:text-white">✕</button>
          </div>
          
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
             <HabitGrid data={gridData} colorTheme="emerald" days={60} />
          </div>
          
          <div className="mt-4 flex justify-end">
             <button onClick={onClose} className="text-sm text-slate-400 hover:text-white">Close</button>
          </div>
       </div>
    </div>
  );
};