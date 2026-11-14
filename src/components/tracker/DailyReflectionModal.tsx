
import React, { useState } from 'react';
import { DayPlan, TaskStatus } from '@/types/tracker';
import { Button } from './Button';

interface Props {
  plan: DayPlan;
  onClose: () => void;
  onComplete: (mood: string, reflection: string) => void;
}

export const DailyReflectionModal: React.FC<Props> = ({ plan, onClose, onComplete }) => {
  const [mood, setMood] = useState<string | null>(null);
  const [reflection, setReflection] = useState('');

  const completedCount = plan.tasks.filter(t => t.status === TaskStatus.COMPLETED).length;
  const totalCount = plan.tasks.length;
  const completionRate = Math.round((completedCount / totalCount) * 100) || 0;

  const moods = [
    { emoji: '😫', label: 'Drained' },
    { emoji: '😐', label: 'Okay' },
    { emoji: '🙂', label: 'Good' },
    { emoji: '🔥', label: 'On Fire' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-800 flex flex-col overflow-hidden">
        <div className="p-6 bg-gradient-to-br from-indigo-900/50 to-slate-900 border-b border-slate-800">
          <h2 className="text-xl font-bold text-slate-100">Wrap Up The Day</h2>
          <p className="text-slate-400 text-sm mt-1">
            You completed {completedCount}/{totalCount} tasks ({completionRate}%).
          </p>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-400 mb-3 uppercase tracking-wider">How are you feeling?</label>
            <div className="flex justify-between gap-2">
              {moods.map((m) => (
                <button
                  key={m.label}
                  onClick={() => setMood(m.label)}
                  className={`flex-1 p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                    mood === m.label 
                      ? 'bg-indigo-600 border-indigo-500 text-white scale-105' 
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:border-slate-600'
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="text-[10px] font-bold uppercase">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider">Quick Reflection</label>
            <textarea
              className="w-full h-32 p-3 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder-slate-600 text-sm"
              placeholder="What went well? What blocked you? Clear your mind for tomorrow..."
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
            />
          </div>
        </div>

        <div className="p-6 border-t border-slate-800 flex gap-3">
           <Button variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
           <Button 
             onClick={() => onComplete(mood || 'Neutral', reflection)} 
             className="flex-[2]"
             disabled={!mood}
           >
             Close Day & Save
           </Button>
        </div>
      </div>
    </div>
  );
};
