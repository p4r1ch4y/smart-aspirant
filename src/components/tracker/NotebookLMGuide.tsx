
import React from 'react';
import { AppState } from '@/types/tracker';
import { Button } from './Button';
import { copyToClipboard } from '@/components/handoff/browser';

interface Props {
  state: AppState;
  onClose: () => void;
}

export const NotebookLMGuide: React.FC<Props> = ({ state, onClose }) => {
  // Generate context from state for the user to copy
  const contextData = `
# Student Profile
Goal: ${state.userProfile?.mainGoal}
Current Level: ${state.userProfile?.experienceLevel}
Available Hours/Day: ${state.userProfile?.availabilityHours}

# Current Study Plan
${state.currentDayPlan?.tasks.map(t => `- [${t.status}] ${t.title}: ${t.description}`).join('\n')}

# Recent Study Notes
${state.currentDayPlan?.tasks.filter(t => t.notes).map(t => `## ${t.title}\n${t.notes}`).join('\n') || "No notes recorded yet."}

# Backlog / Missed Items
${state.backlog.map(t => `- ${t.title}`).join('\n') || "No backlog."}
  `.trim();

  // copyToClipboard returns false instead of throwing where the Clipboard API is missing
  // (plain HTTP on a LAN address, older browsers).
  const handleCopy = () => {
    void copyToClipboard(contextData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl shadow-2xl shadow-black w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] border border-slate-800">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 p-6 flex justify-between items-start shrink-0 border-b border-blue-800">
           <div>
             <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <span>NotebookLM Setup</span>
                <span className="bg-slate-100/10 text-xs px-2 py-0.5 rounded-full border border-slate-100/20">Beta</span>
             </h2>
             <p className="text-blue-200 text-sm mt-1">Turn your study plan into an AI Audio Overview.</p>
           </div>
           <button onClick={onClose} className="text-slate-100/70 hover:text-slate-100 transition-colors">
             <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
           </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto">
           <div className="space-y-5">
              <div className="flex gap-4 items-start group">
                 <div className="w-8 h-8 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold shrink-0 group-hover:bg-blue-800 transition-colors border border-blue-700">1</div>
                 <div>
                    <h3 className="font-semibold text-slate-200">Launch NotebookLM</h3>
                    <p className="text-sm text-slate-400 mb-2">Open Google&apos;s NotebookLM and click <span className="font-mono text-xs bg-slate-800 text-slate-300 px-1 py-0.5 rounded border border-slate-700">New Notebook</span>.</p>
                    <a href="https://notebooklm.google.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-400 text-sm font-bold hover:underline hover:text-blue-300">
                        Open NotebookLM <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                    </a>
                 </div>
              </div>

              <div className="flex gap-4 items-start group">
                 <div className="w-8 h-8 rounded-full bg-blue-900 text-blue-300 flex items-center justify-center font-bold shrink-0 group-hover:bg-blue-800 transition-colors border border-blue-700">2</div>
                 <div>
                    <h3 className="font-semibold text-slate-200">Add Your Context</h3>
                    <p className="text-sm text-slate-400">
                        In NotebookLM, click <span className="font-bold text-slate-300">Add source</span> → <span className="font-bold text-slate-300">Copied text</span>.
                        <br/>
                        Paste the data below to give the AI context about your exact schedule and notes.
                    </p>
                 </div>
              </div>
           </div>

           <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="flex justify-between items-center mb-2">
                 <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Study Context Data</span>
                 <button 
                    onClick={handleCopy} 
                    className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 bg-blue-900/20 px-2 py-1 rounded border border-blue-800 hover:border-blue-700 transition-all active:scale-95"
                 >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    Copy to Clipboard
                 </button>
              </div>
              <textarea 
                readOnly 
                value={contextData}
                className="w-full h-32 text-xs bg-slate-900 border border-slate-800 rounded-lg p-3 text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none font-mono"
              />
           </div>
        </div>
        
        <div className="p-6 pt-2 shrink-0">
             <Button onClick={onClose} className="w-full">Done</Button>
        </div>
      </div>
    </div>
  );
};
