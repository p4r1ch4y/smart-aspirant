
import React, { useRef, useState } from 'react';
import { UserProfile, DayPlan, TaskStatus } from '@/types/tracker';
import { Button } from './Button';

interface Props {
  profile: UserProfile;
  history: DayPlan[];
  onClose: () => void;
}

interface Badge {
  id: string;
  icon: string;
  name: string;
  description: string;
  condition: (p: UserProfile, h: DayPlan[]) => boolean;
  color: string;
}

export const AchievementsModal: React.FC<Props> = ({ profile, history, onClose }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const badges: Badge[] = [
    {
      id: 'streak_3',
      icon: '🔥',
      name: 'Heating Up',
      description: 'Reach a 3-day streak',
      condition: (p) => p.streak >= 3,
      color: 'text-orange-500 bg-orange-900/20 border-orange-500/50'
    },
    {
      id: 'streak_7',
      icon: '🚀',
      name: 'Unstoppable',
      description: 'Reach a 7-day streak',
      condition: (p) => p.streak >= 7,
      color: 'text-indigo-500 bg-indigo-900/20 border-indigo-500/50'
    },
    {
      id: 'xp_1000',
      icon: '✨',
      name: 'Novice Scholar',
      description: 'Earn 1000 XP',
      condition: (p) => p.xp >= 1000,
      color: 'text-yellow-500 bg-yellow-900/20 border-yellow-500/50'
    },
    {
      id: 'early_bird',
      icon: '🌅',
      name: 'Early Bird',
      description: 'Complete a task before 9 AM',
      condition: (_, h) => h.some(d => d.tasks.some(t => t.status === TaskStatus.COMPLETED && new Date(d.date).getHours() < 9)), // Approximation
      color: 'text-sky-500 bg-sky-900/20 border-sky-500/50'
    },
    {
      id: 'bounce_back',
      icon: '🛡️',
      name: 'Bounce Back',
      description: 'Complete a Recovery task',
      condition: (_, h) => h.some(d => d.tasks.some(t => t.type === 'RECOVERY' && t.status === TaskStatus.COMPLETED)),
      color: 'text-emerald-500 bg-emerald-900/20 border-emerald-500/50'
    },
    {
      id: 'night_owl',
      icon: '🦉',
      name: 'Night Owl',
      description: 'Complete a task after 10 PM',
      condition: (_, h) => h.some(d => d.tasks.some(t => t.status === TaskStatus.COMPLETED && new Date(d.date).getHours() >= 22)), // Approximation
      color: 'text-purple-500 bg-purple-900/20 border-purple-500/50'
    }
  ];

  const handleShare = async () => {
    if (!cardRef.current) return;
    setIsExporting(true);
    
    try {
        await new Promise(resolve => setTimeout(resolve, 100)); // Render delay
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(cardRef.current, {
            backgroundColor: '#0F172A',
            scale: 2,
            logging: false,
            useCORS: true
        });
        const image = canvas.toDataURL("image/png");
        const link = document.createElement('a');
        link.href = image;
        link.download = `adaptive-stats-${profile.name}.png`;
        link.click();
    } catch (e) {
        console.error("Export failed", e);
    } finally {
        setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fade-in backdrop-blur-sm" onClick={onClose}>
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-800 flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
               <span>🏆</span> Achievements
            </h2>
            <button onClick={onClose} className="text-slate-500 hover:text-slate-300">✕</button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6">
            
            {/* Shareable Card Area */}
            <div ref={cardRef} className="bg-slate-900 p-2 rounded-xl">
               <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/30 p-6 rounded-xl relative overflow-hidden">
                  <div className="relative z-10 flex justify-between items-center mb-6">
                      <div>
                          <h3 className="text-2xl font-bold text-white mb-1">{profile.name}&apos;s Stats</h3>
                          <p className="text-indigo-300 text-xs font-bold uppercase tracking-wider">Adaptive Planner</p>
                      </div>
                      <div className="text-right">
                          <div className="text-3xl font-bold text-white">{profile.xp.toLocaleString()}</div>
                          <div className="text-xs text-slate-400 font-bold uppercase">Total XP</div>
                      </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                          <div className="text-xl mb-1">🔥</div>
                          <div className="text-xl font-bold text-slate-200">{profile.streak} Days</div>
                          <div className="text-xs text-slate-500 font-bold uppercase">Current Streak</div>
                      </div>
                      <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                          <div className="text-xl mb-1">📚</div>
                          <div className="text-xl font-bold text-slate-200">{history.length} Days</div>
                          <div className="text-xs text-slate-500 font-bold uppercase">Tracked Active</div>
                      </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {badges.filter(b => b.condition(profile, history)).slice(0, 3).map(badge => (
                        <div key={badge.id} className="bg-slate-900/80 p-2 rounded-lg border border-slate-700 flex flex-col items-center text-center">
                            <span className="text-2xl mb-1">{badge.icon}</span>
                            <span className="text-[10px] font-bold text-slate-300">{badge.name}</span>
                        </div>
                    ))}
                  </div>
                  
                  {/* Watermark for export */}
                  <div className="absolute bottom-2 right-4 opacity-10 text-[100px] font-bold text-white pointer-events-none">A</div>
               </div>
            </div>

            <div className="mt-6 flex justify-center">
                <Button onClick={handleShare} isLoading={isExporting} className="w-full sm:w-auto">
                    Save Share Card 📸
                </Button>
            </div>

            <hr className="my-6 border-slate-800"/>

            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">All Badges</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {badges.map(badge => {
                    const isUnlocked = badge.condition(profile, history);
                    return (
                        <div 
                            key={badge.id} 
                            className={`
                            relative p-4 rounded-xl border flex flex-col items-center text-center transition-all
                            ${isUnlocked ? `bg-slate-900 ${badge.color}` : 'bg-slate-950 border-slate-800 opacity-50 grayscale'}
                            `}
                        >
                            <div className="text-4xl mb-2">{badge.icon}</div>
                            <h3 className="font-bold text-slate-200 text-sm mb-1">{badge.name}</h3>
                            <p className="text-xs text-slate-400 leading-snug">{badge.description}</p>
                            {!isUnlocked && (
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-xl">
                                    <span className="text-xs font-bold text-slate-500 bg-black/80 px-2 py-1 rounded">Locked</span>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
      </div>
    </div>
  );
};
