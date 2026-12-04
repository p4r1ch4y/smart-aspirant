import React, { useState } from 'react';
import { Button } from './Button';
import { parseNaturalLanguageTask, aiErrorMessage } from '@/services/geminiService';
import { useGeminiKey } from '@/services/ai/useGeminiKey';
import { Task, TaskStatus } from '@/types/tracker';
import { v4 as uuidv4 } from 'uuid';

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  start: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface Props {
  userGoal: string;
  onAddTask: (task: Task) => void;
}

export const SmartAddTask: React.FC<Props> = ({ userGoal, onAddTask }) => {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { hasKey } = useGeminiKey();

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;

    setIsProcessing(true);
    setError(null);
    try {
      // Without a key the text is added as typed, as a plain 30 minute task chosen by the user.
      // With a key, a failed AI call adds nothing and keeps the text so it can be retried.
      const parsed: Partial<Task> = hasKey ? await parseNaturalLanguageTask(input, userGoal) : {};
      
      const newTask: Task = {
        id: uuidv4(),
        title: parsed.title || input,
        description: parsed.description || '',
        durationMinutes: parsed.durationMinutes || 30,
        type: parsed.type || 'CORE',
        subject: parsed.subject || 'General',
        topic: parsed.topic || 'General',
        status: TaskStatus.PENDING
      };

      onAddTask(newTask);
      setInput('');
    } catch (error) {
      setError(`${aiErrorMessage(error)} Nothing was added; your text is still here.`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicClick = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input not supported in this browser.");
      return;
    }

    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      // Optional: Auto-submit if voice? Let's user review first.
    };

    recognition.start();
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full max-w-2xl mx-auto mb-6 group z-30">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-lg">✨</span>
        </div>
        <input 
            type="text" 
            className="block w-full pl-10 pr-24 py-3 bg-slate-900 border border-slate-700 rounded-xl text-sm shadow-sm placeholder-slate-500 text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
            placeholder="Type 'Read History ch 3 for 45 mins'..."
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={isProcessing}
        />
        <div className="absolute inset-y-0 right-1 flex items-center gap-1">
             <button
                type="button"
                onClick={handleMicClick}
                className={`p-2 rounded-lg transition-colors ${isListening ? 'text-rose-500 animate-pulse bg-rose-900/20' : 'text-slate-400 hover:text-indigo-400 hover:bg-slate-800'}`}
                title="Voice Input"
             >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
             </button>
             <Button 
                type="submit" 
                className="h-8 text-xs px-3 py-0" 
                disabled={!input || isProcessing}
                isLoading={isProcessing}
             >
                Add
             </Button>
        </div>
        {/* Glow effect on focus */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl blur opacity-20 group-focus-within:opacity-50 transition duration-500 -z-10"></div>
        {error && (
            <p role="alert" className="absolute left-0 top-full mt-2 text-xs text-rose-400">{error}</p>
        )}
    </form>
  );
};