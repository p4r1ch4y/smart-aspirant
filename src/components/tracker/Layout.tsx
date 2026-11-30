import React from 'react';

export const Layout: React.FC<{ children: React.ReactNode, style?: React.CSSProperties }> = ({ children, style }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex justify-center transition-colors duration-500" style={style}>
      <div className="w-full max-w-md md:max-w-2xl lg:max-w-4xl min-h-screen bg-slate-900 shadow-2xl shadow-black flex flex-col relative border-x border-slate-800">
        {/* The one h1 for every planner screen, including loading and study mode. Screens use h2 for their own titles. */}
        <h1 className="sr-only">Adaptive Planner</h1>
        {children}
      </div>
    </div>
  );
};
