import React, { useState, useMemo, useRef } from 'react';
import { DayPlan, TaskStatus } from '@/types/tracker';
import { HabitGrid } from './HabitGrid';
import { SubjectGraphModal } from './SubjectGraphModal';

interface Props {
  history: DayPlan[];
  currentPlan: DayPlan | null;
  userName?: string;
}

type ViewMode = 'GRID' | 'TREE';

export const ActivityGraph: React.FC<Props> = ({ history, currentPlan, userName }) => {
  const [mode, setMode] = useState<ViewMode>('GRID');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL'); // Used for Tree view filtering mainly
  const [showSubjectModal, setShowSubjectModal] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1); // Visual scale for HabitGrid container
  const [isExporting, setIsExporting] = useState(false);
  const graphRef = useRef<HTMLDivElement>(null);

  // Combine history and current day
  const allDays = useMemo(() => [...history, ...(currentPlan ? [currentPlan] : [])], [history, currentPlan]);

  // Extract all unique subjects
  const subjects = useMemo(() => {
    const set = new Set<string>();
    allDays.forEach(day => {
      day.tasks.forEach(task => {
        if (task.subject) set.add(task.subject);
      });
    });
    return Array.from(set).sort();
  }, [allDays]);

  // Prepare data for HabitGrid (Main View - All Subjects)
  const gridData = useMemo(() => {
    const data: Record<string, number> = {};
    allDays.forEach(day => {
        // Calculate "Density" based on completion rate
        const total = day.tasks.length;
        if (total === 0) {
            data[day.id] = 0;
            return;
        }
        const completed = day.tasks.filter(t => t.status === TaskStatus.COMPLETED).length;
        const ratio = completed / total;
        data[day.id] = ratio; // 0.0 to 1.0
    });
    return data;
  }, [allDays]);

  // Filter days for Tree View
  const daysToDisplay = useMemo(() => {
    if (selectedSubject === 'ALL') return allDays;
    return allDays.filter(day => day.tasks.some(t => t.subject === selectedSubject));
  }, [allDays, selectedSubject]);

  const handleExport = async () => {
    if (!graphRef.current) return;
    setIsExporting(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(graphRef.current, {
        backgroundColor: '#0F172A',
        scale: 2,
        logging: false,
        useCORS: true
      });
      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.href = image;
      link.download = `${userName || 'Student'}_Momentum.png`;
      link.click();
    } catch (err) {
      console.error("Export failed", err);
    } finally {
      setIsExporting(false);
    }
  };

  const calculateDaysToShow = () => {
      // Approximate 2 weeks per row for mobile, more for desktop?
      // Actually HabitGrid is flexible. Let's show last 60 days.
      return 60;
  };

  return (
    <>
    {showSubjectModal && (
        <SubjectGraphModal 
            subject={showSubjectModal}
            history={history}
            currentPlan={currentPlan}
            onClose={() => setShowSubjectModal(null)}
        />
    )}

    <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-sm mb-6 overflow-hidden">
      {/* Controls Header */}
      <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
          Learning Momentum
        </h3>
        
        <div className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
           {/* Subject Filter (For Grid Modal Trigger or Tree Filter) */}
           {subjects.length > 0 && mode === 'TREE' && (
             <select 
               className="bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 rounded-md px-2 py-1.5 outline-none focus:ring-1 focus:ring-indigo-500"
               value={selectedSubject}
               onChange={(e) => setSelectedSubject(e.target.value)}
             >
               <option value="ALL">All Subjects</option>
               {subjects.map(s => <option key={s} value={s}>{s}</option>)}
             </select>
           )}
           
           {/* If Grid Mode, show Subjects as clickable tags instead of dropdown filter */}
           {mode === 'GRID' && subjects.length > 0 && (
               <div className="flex gap-1 overflow-x-auto max-w-[150px] sm:max-w-none no-scrollbar">
                   {subjects.map(s => (
                       <button 
                         key={s} 
                         onClick={() => setShowSubjectModal(s)}
                         className="px-2 py-1 rounded bg-slate-800 text-[10px] text-slate-400 border border-slate-700 hover:border-indigo-500 hover:text-indigo-400 whitespace-nowrap"
                       >
                         {s}
                       </button>
                   ))}
               </div>
           )}

           {/* View Mode */}
           <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700 shrink-0">
            <button onClick={() => setMode('GRID')} className={`px-2 py-1 rounded text-xs font-medium ${mode === 'GRID' ? 'bg-slate-700 text-slate-100 shadow' : 'text-slate-500'}`}>Grid</button>
            <button onClick={() => setMode('TREE')} className={`px-2 py-1 rounded text-xs font-medium ${mode === 'TREE' ? 'bg-slate-700 text-slate-100 shadow' : 'text-slate-500'}`}>List</button>
          </div>

           {/* Export Button */}
           <button 
             onClick={handleExport}
             disabled={isExporting}
             className="ml-auto sm:ml-0 flex items-center gap-1 bg-indigo-900/30 hover:bg-indigo-900/50 text-indigo-400 text-xs px-3 py-1.5 rounded-lg border border-indigo-500/30 transition-colors"
           >
             Share
           </button>
        </div>
      </div>

      {/* Graph Area */}
      <div ref={graphRef} className="p-6 bg-slate-900 relative min-h-[160px]">
         
         {isExporting && (
           <div className="mb-6 border-b border-slate-800 pb-4">
              <h2 className="text-2xl font-bold text-white mb-1">{userName || "Student"}&apos;s Progress</h2>
              <p className="text-sm text-indigo-400 font-medium">Generated by Adaptive Planner</p>
           </div>
         )}

         {mode === 'GRID' ? (
            <div className="w-full overflow-x-auto custom-scrollbar pb-2">
                <div style={{ minWidth: 'fit-content' }}>
                    <HabitGrid 
                        data={gridData} 
                        colorTheme="indigo" 
                        days={calculateDaysToShow()} 
                        size={zoom > 1.2 ? 'lg' : zoom < 0.8 ? 'sm' : 'md'}
                    />
                </div>
                {!isExporting && (
                   <p className="mt-2 text-[10px] text-slate-500 italic">
                      Inspired by habits.sh • Click subjects above for details
                   </p>
                )}
            </div>
          ) : (
            <div className="relative pl-4 border-l-2 border-slate-800 space-y-6 py-2 max-h-80 overflow-y-auto custom-scrollbar">
              {daysToDisplay.length === 0 && <p className="text-xs text-slate-500 italic">No activity for {selectedSubject} yet.</p>}
              {daysToDisplay.slice().reverse().map((day) => {
                const total = day.tasks.length;
                const completed = day.tasks.filter(t => t.status === TaskStatus.COMPLETED).length;
                const status = completed / total > 0.5 ? 'GOOD' : 'NEUTRAL';
                
                const labelTask = selectedSubject === 'ALL' 
                    ? day.tasks[0] 
                    : day.tasks.find(t => t.subject === selectedSubject);

                return (
                  <div key={day.id} className="relative animate-fade-in">
                    <div className={`absolute -left-[21px] top-1.5 h-3 w-3 rounded-full border-2 border-slate-900 ring-1 ring-slate-800 ${status === 'GOOD' ? 'bg-indigo-500' : 'bg-slate-700'}`}></div>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-xs font-bold text-slate-500 block mb-0.5">
                          {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                        <p className="text-sm font-medium text-slate-300">
                          {labelTask ? `${labelTask.subject}: ${labelTask.title}` : "Various Tasks"}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isExporting && (
             <div className="mt-8 pt-4 border-t border-slate-800 flex justify-between items-center text-slate-500 text-xs">
                 <span>Gemini Adaptive Planner</span>
                 <span>{new Date().toLocaleDateString()}</span>
             </div>
          )}
      </div>
    </div>
    </>
  );
};