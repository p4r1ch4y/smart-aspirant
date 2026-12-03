
import React, { useState, useEffect } from 'react';
import { Task, StudyResource } from '@/types/tracker';
import { Button } from '@/components/tracker/Button';
import { getStudyResources, summarizeNotes, aiErrorMessage, MAX_NOTES_CHARS } from '@/services/geminiService';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { NoiseGenerator } from '@/components/tracker/NoiseGenerator';
import { getRandomQuote } from '@/services/quotes';

interface Props {
  task: Task;
  onFinish: (notes: string, confidence: number) => void;
  onExit: () => void;
}

type Stage = 'PREP' | 'FOCUS' | 'WRAPUP';

export const StudyMode: React.FC<Props> = ({ task, onFinish, onExit }) => {
  const [stage, setStage] = useState<Stage>('PREP');
  
  // Timer State
  const [timeLeft, setTimeLeft] = useState(task.durationMinutes * 60);
  const [isActive, setIsActive] = useState(false);
  
  // Focus Data
  const [notes, setNotes] = useState(task.notes || '');
  const [resources, setResources] = useState<StudyResource[]>([]);
  const { hasKey } = useGeminiKey();
  const [loadingResources, setLoadingResources] = useState(hasKey);
  const [resourcesError, setResourcesError] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(3);
  const [isSummarizing, setIsSummarizing] = useState(false);
  // AI rewrite of the notes, shown as a suggestion. The original stays until the user picks.
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryTrimmed, setSummaryTrimmed] = useState(false);
  const [finishQuote] = useState(getRandomQuote());

  // Breathing State
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathCount, setBreathCount] = useState(4);

  useEffect(() => {
    // Fetch AI resources on mount, only when the user has saved a key (AI is optional).
    if (!hasKey) return;
    let cancelled = false;
    const fetchResources = async () => {
      setLoadingResources(true);
      setResourcesError(null);
      try {
        const res = await getStudyResources(task.topic + " " + task.title);
        if (!cancelled) setResources(res);
      } catch (error) {
        if (!cancelled) setResourcesError(aiErrorMessage(error));
      } finally {
        if (!cancelled) setLoadingResources(false);
      }
    };
    void fetchResources();
    return () => { cancelled = true; };
  }, [task.topic, task.title, hasKey]);

  // Timer Logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (stage === 'FOCUS' && isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, stage]);

  // Breathing Logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (stage === 'PREP') {
       interval = setInterval(() => {
          setBreathCount(c => {
             if (c === 1) {
                // Switch phase
                setBreathPhase(prev => {
                   if (prev === 'Inhale') return 'Hold';
                   if (prev === 'Hold') return 'Exhale'; // Simplified Box Breathing
                   return 'Inhale';
                });
                return 4;
             }
             return c - 1;
          });
       }, 1000);
    }
    return () => clearInterval(interval);
  }, [stage]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Notes are saved exactly as the user wrote them. AI cleanup is opt-in (see the suggestion box).
  const handleFinishSession = () => {
    onFinish(notes, confidence);
  };

  const handleSummarize = async () => {
    setIsSummarizing(true);
    setSummaryError(null);
    setSuggestion(null);
    setSummaryTrimmed(notes.length > MAX_NOTES_CHARS);
    try {
      setSuggestion(await summarizeNotes(notes, task.title));
    } catch (error) {
      setSummaryError(aiErrorMessage(error));
    } finally {
      setIsSummarizing(false);
    }
  };

  // --- RENDER STAGES ---

  if (stage === 'PREP') {
     return (
        <div className="flex flex-col h-full bg-slate-950 items-center justify-center relative overflow-hidden">
           <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950"></div>
           
           <div className="relative z-10 flex flex-col items-center">
              <h2 className="text-slate-300 text-sm uppercase tracking-widest font-bold mb-8">Pre-Focus Ritual</h2>
              
              <div className="relative flex items-center justify-center mb-12">
                 {/* Breathing Circle Animation */}
                 <div className={`w-64 h-64 rounded-full border-2 border-indigo-500/30 absolute transition-all duration-[4000ms] ease-in-out ${breathPhase === 'Inhale' ? 'scale-110 opacity-100' : 'scale-90 opacity-50'}`}></div>
                 <div className={`w-48 h-48 rounded-full bg-indigo-500/10 blur-xl absolute transition-all duration-[4000ms] ease-in-out ${breathPhase === 'Inhale' ? 'scale-125' : 'scale-75'}`}></div>
                 
                 <div className="text-center">
                    <div className="text-3xl font-bold text-slate-100 mb-2">{breathPhase}</div>
                    <div className="text-indigo-400 font-mono text-xl">{breathCount}</div>
                 </div>
              </div>

              <div className="flex flex-col gap-3 w-64">
                 <Button onClick={() => { setStage('FOCUS'); setIsActive(true); }} className="w-full py-3 shadow-lg shadow-indigo-900/20">
                    I&apos;m Ready to Focus
                 </Button>
                 <button onClick={onExit} className="text-slate-500 text-xs hover:text-slate-300">Cancel Session</button>
              </div>
           </div>
        </div>
     );
  }

  if (stage === 'WRAPUP') {
    return (
      <div className="flex flex-col h-full p-8 justify-center bg-slate-950 animate-fade-in">
        <h2 className="text-2xl font-bold text-slate-100 mb-2 text-center">Session Complete!</h2>
        <p className="text-slate-400 text-center text-sm mb-8 italic">&quot;{finishQuote.text}&quot;</p>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">How confident do you feel?</label>
            <div className="flex justify-between gap-2">
              {[1, 2, 3, 4, 5].map(v => (
                <button
                  key={v}
                  onClick={() => setConfidence(v)}
                  className={`h-12 w-12 rounded-full font-bold text-lg transition-all ${
                    confidence === v 
                      ? 'bg-indigo-600 text-white scale-110 shadow-lg shadow-indigo-900/50' 
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-slate-500 mt-2 px-1">
              <span>Lost</span>
              <span>Master</span>
            </div>
          </div>

          <Button 
            className="w-full" 
            onClick={handleFinishSession}
          >
            Save Progress & Return
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-950">
      {/* Top Bar: Timer */}
      <div className="bg-slate-900 text-slate-100 p-6 flex justify-between items-center sticky top-[calc(3.5rem+1px+env(safe-area-inset-top))] z-10 border-b border-slate-800">
        <div>
          <h2 className="text-sm opacity-75 truncate max-w-[200px] text-slate-300">{task.title}</h2>
          <div className="font-mono text-3xl font-bold tracking-wider">{formatTime(timeLeft)}</div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsActive(!isActive)}
            className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors shadow-lg ${
              isActive ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            {isActive ? (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            ) : (
                <svg className="w-5 h-5 pl-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            )}
          </button>
          <button onClick={() => setStage('WRAPUP')} className="h-12 w-12 rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center justify-center border border-slate-700">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-6">
          
          <div className="flex justify-between items-center">
             <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deep Focus Tools</h3>
             <NoiseGenerator />
          </div>

          {/* AI Resources */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">AI Context Assists</h3>
            {!hasKey ? (
                <p className="text-sm text-slate-500">AI assists are optional. Add your Gemini key in Settings to see suggestions here.</p>
            ) : loadingResources ? (
               <div className="space-y-2 animate-pulse">
                 <div className="h-16 bg-slate-800 rounded-lg"></div>
                 <div className="h-16 bg-slate-800 rounded-lg"></div>
               </div>
            ) : resourcesError ? (
                <p role="alert" className="text-sm text-rose-400">{resourcesError}</p>
            ) : resources.length > 0 ? (
               <div className="space-y-3">
                 {resources.map((r, i) => (
                   <div key={i} className="p-3 bg-indigo-900/20 rounded-lg border border-indigo-500/30">
                     <div className="flex justify-between mb-1">
                       <span className="text-xs font-bold text-indigo-400">{r.type}</span>
                     </div>
                     <p className="text-sm font-semibold text-slate-200">{r.title}</p>
                     <p className="text-xs text-slate-400 mt-1">{r.summary}</p>
                   </div>
                 ))}
               </div>
            ) : (
                <p className="text-sm text-slate-500">No specific resources found.</p>
            )}
          </div>

          {/* Notes Area */}
          <div className="h-full">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Quick Notes</h3>
            <textarea
              className="w-full h-64 p-4 text-sm bg-slate-800 border border-slate-700 text-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-slate-800 transition-all outline-none resize-none placeholder-slate-500"
              placeholder="Type rough bullets here; AI will organize them later..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="mt-2 flex items-center gap-3">
              <Button
                variant="secondary"
                className="text-xs py-1"
                onClick={handleSummarize}
                isLoading={isSummarizing}
                disabled={!hasKey || notes.trim().length < 20}
              >
                Clean up with AI
              </Button>
              {!hasKey && <span className="text-xs text-slate-500">Needs your Gemini key (Settings)</span>}
            </div>
            {summaryError && <p role="alert" className="mt-2 text-xs text-rose-400">{summaryError} Your notes are unchanged.</p>}
            {suggestion && (
              <div className="mt-3 p-3 rounded-lg border border-indigo-500/30 bg-indigo-900/20">
                <p className="text-xs font-bold text-indigo-400 uppercase mb-2">AI suggestion (your notes are unchanged until you choose)</p>
                {summaryTrimmed && (
                  <p className="text-xs text-amber-400 mb-2">Your notes were longer than {MAX_NOTES_CHARS} characters, so only the first {MAX_NOTES_CHARS} were sent.</p>
                )}
                <pre className="whitespace-pre-wrap text-sm text-slate-200 font-sans max-h-48 overflow-y-auto">{suggestion}</pre>
                <div className="mt-3 flex gap-2">
                  <Button className="text-xs py-1" onClick={() => { setNotes(suggestion); setSuggestion(null); }}>Replace my notes</Button>
                  <Button variant="secondary" className="text-xs py-1" onClick={() => { setNotes(prev => `${prev.trimEnd()}\n\n${suggestion}`); setSuggestion(null); }}>Add below my notes</Button>
                  <Button variant="ghost" className="text-xs py-1" onClick={() => setSuggestion(null)}>Discard</Button>
                </div>
              </div>
            )}
          </div>

          <div className="pb-8">
             <button onClick={onExit} className="text-sm text-slate-500 underline hover:text-slate-300">Cancel Session</button>
          </div>
        </div>
      </div>
    </div>
  );
};
