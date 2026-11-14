import React from 'react';
import { toLocalDateKey } from '@/utils/date';

interface Props {
  // Can either be a list of dates (for boolean habits) or a map of date->value (for study density)
  data: string[] | Record<string, number>; 
  colorTheme: string; // 'emerald' | 'indigo' | 'rose' | 'amber' etc.
  startDate?: Date;
  days?: number;
  onToggle?: (date: string) => void;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const HabitGrid: React.FC<Props> = ({ 
  data, 
  colorTheme, 
  startDate, 
  days = 28, 
  onToggle, 
  size = 'md',
  label
}) => {
  const cellSize = size === 'sm' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-6 h-6';
  const gap = size === 'sm' ? 'gap-0.5' : 'gap-1';
  
  // Calculate date range
  const endDate = new Date();
  const effectiveStartDate = startDate || new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));
  
  // Generate dates array
  const dates: Date[] = [];
  const current = new Date(effectiveStartDate);
  // Ensure we start on a clean boundary if needed, but for row-major wrapping we just list them
  // To match habits.sh row-major look, we usually just render last N days
  for (let i = 0; i < days; i++) {
     dates.push(new Date(current));
     current.setDate(current.getDate() + 1);
  }

  const getDateStr = (d: Date) => toLocalDateKey(d);

  const getColor = (dateStr: string) => {
    let intensity = 0;
    
    if (Array.isArray(data)) {
        // Boolean mode (Habits)
        intensity = data.includes(dateStr) ? 4 : 0;
    } else {
        // Value mode (Study History)
        const val = data[dateStr] || 0;
        if (val > 0.75) intensity = 4;
        else if (val > 0.5) intensity = 3;
        else if (val > 0.25) intensity = 2;
        else if (val > 0) intensity = 1;
    }

    // Default 'slate' for empty
    if (intensity === 0) return 'bg-slate-800/50 hover:bg-slate-800';

    // Tailwind color mapping
    // We construct the class name safely. Note: In a real build system ensure these are safelisted.
    // For this simple case we assume basic colors are available.
    // Supported: indigo, emerald, rose, amber, sky, fuchsia
    const base = colorTheme;
    switch(intensity) {
        case 1: return `bg-${base}-900/40`;
        case 2: return `bg-${base}-800/60`;
        case 3: return `bg-${base}-600/80`;
        case 4: return `bg-${base}-500`;
        default: return 'bg-slate-800';
    }
  };

  return (
    <div className="flex flex-col">
       {label && <span className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">{label}</span>}
       <div className={`flex flex-wrap ${gap}`}>
          {dates.map(date => {
             const dStr = getDateStr(date);
             const colorClass = getColor(dStr);
             
             return (
               <div 
                 key={dStr}
                 onClick={() => onToggle && onToggle(dStr)}
                 className={`
                    ${cellSize} rounded-sm transition-all duration-200 
                    ${colorClass} 
                    ${onToggle ? 'cursor-pointer hover:ring-1 hover:ring-white/20' : ''}
                    relative group
                 `}
               >
                  <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
                     <div className="bg-slate-900 text-white text-[10px] px-2 py-1 rounded border border-slate-700 whitespace-nowrap shadow-xl">
                        {date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                     </div>
                  </div>
               </div>
             );
          })}
       </div>
    </div>
  );
};