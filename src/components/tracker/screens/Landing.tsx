
import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/tracker/Button';
import { AuthModal } from '@/components/tracker/AuthModal';
import { HabitGrid } from '@/components/tracker/HabitGrid';

interface Props {
  onStart: () => void;
  mode: 'LIGHT' | 'DARK';
  onToggleMode: () => void;
}

export const Landing: React.FC<Props> = ({ onStart, mode, onToggleMode }) => {
  const [showAuth, setShowAuth] = useState(false);

  // Mock data for the visual demo
  const [mockHabitData] = useState(() =>
    Array.from({ length: 14 }, () => Math.random() > 0.3 ? new Date().toISOString() : '').filter(Boolean)
  );

  return (
    <div className="flex flex-col min-h-full bg-slate-950 text-slate-100 overflow-y-auto relative scroll-smooth transition-colors duration-500">
      {showAuth && (
          <AuthModal 
            onClose={() => setShowAuth(false)} 
            onLoginSuccess={() => {
                setShowAuth(false);
                onStart(); 
            }} 
          />
      )}

      {/* Navigation */}
      {/* Absolute, not fixed: a fixed bar would cover the app's own top bar and bottom tab bar. */}
      <nav className="absolute inset-x-0 top-0 p-6 flex justify-between items-center z-10 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/50">
         <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/30">A</div>
            <span className="font-bold text-lg tracking-tight text-slate-100">AdaptivePlanner</span>
         </div>
         <div className="flex gap-2 items-center">
             <button 
                onClick={onToggleMode}
                className="inline-flex size-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/50 hover:text-indigo-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                title={mode === 'DARK' ? "Switch to Light Mode" : "Switch to Dark Mode"}
                aria-label={mode === 'DARK' ? "Switch to Light Mode" : "Switch to Dark Mode"}
             >
                {mode === 'DARK' ? (
                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                ) : (
                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                )}
             </button>
             <button 
                onClick={() => setShowAuth(true)}
                className="inline-flex min-h-11 items-center px-3 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
             >
                Log In
             </button>
             <Button onClick={onStart} className="text-xs px-4 py-2 min-h-11 hidden sm:flex">
                Get Started
             </Button>
         </div>
      </nav>

      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center min-h-[90vh] p-8 pt-32 text-center relative overflow-hidden">
        {/* Abstract Background Orbs - pointer-events-none added to prevent blocking clicks */}
        <div className="absolute top-20 left-10 w-64 h-64 bg-indigo-600/20 rounded-full blur-[100px] animate-float pointer-events-none" style={{ animationDelay: '0s' }}></div>
        <div className="absolute bottom-20 right-10 w-64 h-64 bg-purple-600/20 rounded-full blur-[100px] animate-float pointer-events-none" style={{ animationDelay: '2s' }}></div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-indigo-400 text-xs font-bold uppercase tracking-wide mb-8 animate-fade-in shadow-xl relative z-10">
           <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
           </span>
           Meet your new study companion
        </div>
        
        <h2 className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-6 animate-slide-up relative z-10 text-slate-100">
          The planner that <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-400 bg-300% animate-gradient">actually gets you.</span>
        </h2>
        
        <p className="text-lg md:text-xl text-slate-400 max-w-lg mx-auto leading-relaxed mb-10 animate-slide-up relative z-10" style={{ animationDelay: '0.1s' }}>
           Life gets messy. Classes get missed. We don&apos;t judge, we just <span className="text-slate-200 font-semibold">recalibrate</span> your path so you never feel behind again.
        </p>

        <div className="w-full max-w-sm animate-slide-up relative z-20 mx-auto" style={{ animationDelay: '0.2s' }}>
          <Button onClick={onStart} className="w-full text-lg py-4 shadow-2xl shadow-indigo-900/40 hover:scale-[1.02] transition-transform">
            Start Your Journey
          </Button>
          <p className="text-sm text-slate-400 mt-4">
            Preparing for a government exam?{' '}
            <Link href="/welcome" className="inline-flex min-h-11 items-center text-indigo-400 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400">Pick your exams first</Link>{' '}
            and the planner fills itself in.
          </p>
          <p className="text-xs text-slate-500 mt-4">Free forever for students • No credit card required</p>
        </div>
      </section>

      {/* Story Section 1: The Buddy Logic */}
      <section className="py-24 px-8 bg-slate-900/50 relative border-t border-slate-800">
         <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 items-center">
            
            <div className="order-2 md:order-1 relative">
               {/* Chat UI Demo */}
               <div className="space-y-4 max-w-sm mx-auto md:ml-0">
                  {/* User Message */}
                  <div className="flex gap-3 justify-end animate-slide-up">
                     <div className="bg-indigo-600 text-white p-3 rounded-2xl rounded-tr-sm text-sm shadow-lg max-w-[80%]">
                        I missed my 2-hour lecture today... I&apos;m so stressed!
                     </div>
                     <div className="w-8 h-8 rounded-full bg-indigo-900 border border-indigo-700 flex items-center justify-center text-xs shrink-0 text-indigo-100">You</div>
                  </div>

                  {/* AI Response */}
                  <div className="flex gap-3 animate-slide-up" style={{ animationDelay: '0.5s' }}>
                     <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-lg shadow-emerald-500/20">AI</div>
                     <div className="bg-slate-800 text-slate-200 p-4 rounded-2xl rounded-tl-sm text-sm border border-slate-700 shadow-xl relative">
                        <p className="mb-2">Take a deep breath. It happens!</p>
                        <div className="bg-slate-900/50 p-2 rounded border border-slate-700/50 mb-2">
                           <div className="flex items-center gap-2 mb-1">
                              <span className="text-emerald-400 text-xs">●</span>
                              <span className="font-bold text-xs">Plan Updated</span>
                           </div>
                           <p className="text-xs text-slate-400">Moved lecture to Saturday + Added 15min summary for tomorrow morning.</p>
                        </div>
                        <p>You&apos;re still on track for the exam.</p>
                     </div>
                  </div>
               </div>
            </div>

            <div className="order-1 md:order-2 space-y-6">
                <div className="inline-block p-3 rounded-xl bg-slate-800 border border-slate-700">
                   <span aria-hidden="true" className="material-symbols-outlined text-3xl text-indigo-400">handshake</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-100">A schedule that forgives.</h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                   Rigid planners break the moment you slip up. Adaptive Planner acts like a smart tutor, absorbing the shock of a bad day and instantly creating a recovery plan that fits your energy.
                </p>
                <div className="flex gap-4 pt-4">
                   <div className="flex items-center gap-2 text-sm text-slate-300">
                      <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      <span>Instant Recalibration</span>
                   </div>
                   <div className="flex items-center gap-2 text-sm text-slate-300">
                      <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      <span>No Guilt Trips</span>
                   </div>
                </div>
            </div>
         </div>
      </section>

      {/* Story Section 2: Holistic Habits */}
      <section className="py-24 px-8 bg-slate-950 relative">
         <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-12 items-center">
            
            <div className="space-y-6">
                <div className="inline-block p-3 rounded-xl bg-slate-800 border border-slate-700">
                   <span aria-hidden="true" className="material-symbols-outlined text-3xl text-emerald-400">spa</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-100">Build the whole student.</h2>
                <p className="text-slate-400 text-lg leading-relaxed">
                   Success isn&apos;t just about studying 12 hours a day. It&apos;s about sleep, exercise, and mental health. Track your habits side-by-side with your coursework to build sustainable momentum.
                </p>
                <p className="text-indigo-400 font-medium">Inspired by the &quot;Github Graph&quot; philosophy.</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-2xl relative overflow-hidden group hover:border-indigo-500/30 transition-colors">
                <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-40 transition-opacity">
                   <svg className="w-24 h-24 text-slate-100" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                </div>
                
                <div className="space-y-6 relative z-10">
                   <div>
                      <div className="flex justify-between mb-2">
                         <h4 className="font-bold text-slate-200">Study Streak</h4>
                         <span className="text-xs text-indigo-400 font-bold bg-indigo-900/20 px-2 py-0.5 rounded">Current Focus</span>
                      </div>
                      <HabitGrid data={mockHabitData} colorTheme="indigo" days={21} />
                   </div>
                   
                   <div>
                      <div className="flex justify-between mb-2">
                         <h4 className="font-bold text-slate-200">Gym & Health</h4>
                         <span className="text-xs text-emerald-400 font-bold bg-emerald-900/20 px-2 py-0.5 rounded">Lifestyle</span>
                      </div>
                      <HabitGrid data={mockHabitData.slice(0, 10)} colorTheme="emerald" days={21} />
                   </div>
                </div>
            </div>

         </div>
      </section>

      {/* Feature Grid: "The Toolkit" */}
      <section className="py-24 px-8 bg-slate-900 border-t border-slate-800">
         <div className="max-w-6xl mx-auto text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-slate-100">Your Intelligent Toolkit</h2>
            <p className="text-slate-400">Everything you need to flow, focus, and finish.</p>
         </div>

         <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6">
            <ToolkitCard 
               icon="search"
               title="Context-Aware Search"
               desc="Don't waste time scrolling. We auto-fetch the best docs and videos for your exact topic."
            />
            <ToolkitCard 
               icon="mic"
               title="NotebookLM Ready"
               desc="Export your entire study plan context to Google's NotebookLM for an AI audio overview."
            />
            <ToolkitCard 
               icon="volume_up"
               title="Brown Noise Focus"
               desc="Built-in audio tools to help you enter deep work instantly. No extra apps needed."
            />
         </div>
      </section>

      {/* Footer CTA */}
      <section className="py-32 px-8 text-center bg-gradient-to-b from-slate-950 to-slate-900">
         <div className="max-w-3xl mx-auto space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-100">Ready to find your flow?</h2>
            <p className="text-slate-400 text-lg">
               Join thousands of students who stopped stressing about the plan <br/> and started trusting the process.
            </p>
            <div className="pt-4 flex justify-center">
               <Button onClick={onStart} className="text-lg px-8 py-4 shadow-xl shadow-indigo-600/20 hover:scale-105 transition-transform">
                  Start Being Adaptive
               </Button>
            </div>
         </div>
      </section>

      {/* Footer Links */}
      <footer className="py-8 text-center text-slate-600 text-sm border-t border-slate-900 bg-slate-950">
         <p>
            © {new Date().getFullYear()} Adaptive Planner. Built for the{' '}
            <a 
               href="https://www.kaggle.com/competitions/gemini-3/" 
               target="_blank" 
               rel="noopener noreferrer"
               className="inline-flex min-h-11 items-center hover:text-indigo-400 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
               Google DeepMind - Vibe Code with Gemini 3 Pro in AI Studio
            </a>
         </p>
      </footer>
    </div>
  );
};

const ToolkitCard = ({ icon, title, desc }: { icon: string, title: string, desc: string }) => (
  <div className="bg-slate-950 border border-slate-800 p-8 rounded-2xl hover:border-indigo-500/30 transition-all hover:bg-slate-900 group text-left">
     <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg">
        <span aria-hidden="true" className="material-symbols-outlined text-2xl text-indigo-400">{icon}</span>
     </div>
     <h3 className="font-bold text-xl mb-3 text-slate-200 group-hover:text-white">{title}</h3>
     <p className="text-slate-400 leading-relaxed group-hover:text-slate-300">{desc}</p>
  </div>
);
