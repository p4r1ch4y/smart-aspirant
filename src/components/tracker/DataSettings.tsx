
import React, { useRef, useState, useEffect } from 'react';
import { AppState, AppTheme } from '@/types/tracker';
import { Button } from './Button';
import { validateState } from '@/utils/storage';
import { describeStateProblem } from '@/types/trackerSchema';
import { getSupabaseConfig, saveSupabaseConfig, getClient } from '@/services/supabase';
import { AuthModal } from './AuthModal';
import { toLocalDateKey } from '@/utils/date';

interface Props {
  state: AppState;
  onImport: (newState: AppState) => void;
  onClose: () => void;
}

export const DataSettings: React.FC<Props> = ({ state, onImport, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Cloud Config State
  // The modal only mounts on the client after a click, so reading storage here is safe.
  const [sbUrl, setSbUrl] = useState(() => getSupabaseConfig().url);
  const [sbKey, setSbKey] = useState(() => getSupabaseConfig().key);
  const [showDevConfig, setShowDevConfig] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [isConnected, setIsConnected] = useState(() => !!getClient());
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    const client = getClient();
    if (!client) return;
    let cancelled = false;
    client.auth.getUser().then(({ data }) => {
      if (!cancelled && data.user?.email) setCurrentUser(data.user.email);
    }).catch(() => { /* not signed in; nothing to show */ });
    return () => { cancelled = true; };
  }, []);

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `gemini-planner-backup-${toLocalDateKey()}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    setSuccessMsg("Backup generated!");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleDriveUpload = () => {
    handleExport();
    setSuccessMsg("File ready! Save this to your Google Drive folder.");
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json: unknown = JSON.parse(e.target?.result as string);
        if (validateState(json)) {
          // Older backups may lack the video fields; fill them so the app sees a full state.
          onImport({ ...json, videoCourses: json.videoCourses ?? [], videoNotes: json.videoNotes ?? [] });
          setSuccessMsg("Data restored successfully!");
          setTimeout(() => {
             setSuccessMsg(null);
             onClose();
          }, 1500);
        } else {
          const problem = describeStateProblem(json);
          setError(`This is not a valid backup file, so nothing was imported.${problem ? ` First problem: ${problem}` : ''}`);
        }
      } catch {
        setError("Could not read that file as JSON, so nothing was imported.");
      }
    };
    reader.onerror = () => setError("Could not read that file, so nothing was imported.");
    reader.readAsText(file);
    // Allow choosing the same file again after an error.
    event.target.value = '';
  };

  const handleSaveConfig = () => {
    const success = saveSupabaseConfig(sbUrl, sbKey);
    if (success) {
        setIsConnected(true);
        setSuccessMsg("Configuration saved!");
        setShowDevConfig(false);
    } else {
        setError("Use your project's https://<project>.supabase.co URL and its anon key.");
    }
  };

  const handleLogout = async () => {
    const client = getClient();
    if (client) {
        await client.auth.signOut();
        setCurrentUser(null);
        setSuccessMsg("Logged out.");
    }
  };

  const handleThemeChange = (theme: AppTheme) => {
    if (state.userProfile) {
        onImport({ ...state, userProfile: { ...state.userProfile, theme } });
    }
  };

  const toggleThemeMode = () => {
    if (state.userProfile) {
        const newMode = state.userProfile.themeMode === 'LIGHT' ? 'DARK' : 'LIGHT';
        onImport({ ...state, userProfile: { ...state.userProfile, themeMode: newMode } });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in backdrop-blur-sm">
      {showAuth && (
          <AuthModal 
            onClose={() => setShowAuth(false)} 
            onLoginSuccess={(email) => { setShowAuth(false); setCurrentUser(email); }} 
          />
      )}

      <div className="bg-slate-900 rounded-2xl shadow-2xl shadow-black w-full max-w-md overflow-hidden flex flex-col border border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900 sticky top-0 z-10">
           <h2 className="text-xl font-bold text-slate-100">Settings & Sync</h2>
           <button onClick={onClose} className="text-slate-500 hover:text-slate-300">✕</button>
        </div>

        <div className="p-6 space-y-6">
           {error && (
             <div className="bg-rose-900/20 text-rose-400 p-3 rounded-lg text-sm border border-rose-900/50">
               {error}
             </div>
           )}
           {successMsg && (
             <div className="bg-emerald-900/20 text-emerald-400 p-3 rounded-lg text-sm border border-emerald-900/50">
               {successMsg}
             </div>
           )}

            {/* Appearance Section */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Appearance</h3>
              
              <div className="flex justify-between items-center bg-slate-800/50 p-3 rounded-xl border border-slate-800">
                  <span className="text-sm font-medium text-slate-200">Mode</span>
                  <button 
                     onClick={toggleThemeMode}
                     className={`flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                        state.userProfile?.themeMode === 'LIGHT' 
                        ? 'bg-indigo-100 text-indigo-700 border-indigo-200' 
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                     }`}
                  >
                     {state.userProfile?.themeMode === 'LIGHT' ? '☀️ Light' : '🌙 Dark'}
                  </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {(['DEFAULT', 'MIDNIGHT', 'OCEAN', 'FOREST', 'SUNSET'] as AppTheme[]).map(t => {
                   const colors: Record<string, string> = {
                      DEFAULT: 'bg-[#6366f1]', // Indigo
                      MIDNIGHT: 'bg-[#8b5cf6]', // Violet
                      OCEAN: 'bg-[#0ea5e9]', // Sky
                      FOREST: 'bg-[#10b981]', // Emerald
                      SUNSET: 'bg-[#f97316]' // Orange
                   };
                   const isSelected = (state.userProfile?.theme || 'DEFAULT') === t;
                   return (
                     <button 
                       key={t}
                       onClick={() => handleThemeChange(t)}
                       className={`h-10 rounded-lg border-2 flex items-center justify-center transition-all ${isSelected ? 'border-white ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-900' : 'border-slate-700 opacity-70 hover:opacity-100'} ${colors[t]}`}
                       title={t}
                     >
                       {isSelected && <svg className="w-4 h-4 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                     </button>
                   );
                })}
              </div>
              <p className="text-xs text-slate-500 text-center">{state.userProfile?.theme || 'DEFAULT'} Theme</p>
           </div>

           <div className="h-px bg-slate-800"></div>

           {/* Account Section */}
           <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gemini Cloud Account</h3>
              {isConnected ? (
                  currentUser ? (
                      <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-xl p-4 flex justify-between items-center">
                          <div>
                              <p className="text-sm font-bold text-white">Logged in as</p>
                              <p className="text-xs text-indigo-300">{currentUser}</p>
                          </div>
                          <Button variant="secondary" onClick={handleLogout} className="text-xs">Log Out</Button>
                      </div>
                  ) : (
                      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
                          <p className="text-sm text-slate-400 mb-3">Sign in to sync your progress across devices.</p>
                          <Button onClick={() => setShowAuth(true)} className="w-full justify-center">Log In / Register</Button>
                      </div>
                  )
              ) : (
                   <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
                      <p className="text-sm text-slate-400 mb-2">Database not connected.</p>
                      <button 
                        onClick={() => setShowDevConfig(true)}
                        className="text-xs text-indigo-400 hover:underline"
                      >
                        Setup Connection
                      </button>
                   </div>
              )}
           </div>

           <div className="h-px bg-slate-800"></div>

           {/* Cloud Drive Backup */}
           <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cloud Storage</h3>
              <div className="flex gap-4 items-start bg-slate-800/30 p-4 rounded-xl border border-slate-800">
                  <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0 shadow-sm">
                    <svg className="w-6 h-6" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
                        <path d="m6.6 66.85 25.3-43.8 25.3 43.8z" fill="#0066da"/>
                        <path d="m43.65 23.05 25.3-43.8h-50.6z" fill="#00ac47"/>
                        <path d="m73.55 66.85 12.65-21.9h-50.6l-12.65 21.9z" fill="#ea4335"/>
                        <path d="m43.65 23.05 12.65 21.9-25.3 43.8-12.65-21.9z" fill="#0066da"/>
                        <path d="m86.2 44.95-12.65-21.9-25.3 43.8 12.65 21.9z" fill="#ffba00"/>
                        <path d="m43.65 23.05-12.65-21.9-25.3 43.8 12.65 21.9z" fill="#00ac47"/>
                    </svg>
                  </div>
                  <div className="flex-1">
                      <h4 className="font-semibold text-slate-200 text-sm">Google Drive</h4>
                      <p className="text-xs text-slate-500 mb-3">Upload your data to Google Drive for safe keeping.</p>
                      <Button variant="secondary" onClick={handleDriveUpload} className="w-full justify-center text-xs">
                         Backup to Drive
                      </Button>
                  </div>
              </div>
           </div>

           {/* File Operations */}
           <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Manual File Management</h3>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={handleExport} className="justify-center text-xs">
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Export JSON
                </Button>
                <div>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />
                    <Button variant="secondary" onClick={handleImportClick} className="w-full justify-center text-xs">
                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                        Import JSON
                    </Button>
                </div>
              </div>
           </div>

           {/* Support & Feedback */}
           <div className="pt-4 border-t border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Support</h3>
              <a 
                  href="mailto:iamcsubrata@gmail.com?subject=Gemini Adaptive Planner Feedback"
                  className="flex items-center justify-center gap-2 w-full p-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition-colors text-sm font-medium hover:border-slate-600"
              >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Send Feedback / Report Issue
              </a>
           </div>

           {/* Advanced Developer Settings */}
           <div className="pt-4 border-t border-slate-800">
               <button onClick={() => setShowDevConfig(!showDevConfig)} className="text-[10px] text-slate-600 font-mono hover:text-slate-400 flex items-center gap-1">
                  {showDevConfig ? '▼' : '▶'} Developer Connection Settings
               </button>

               {showDevConfig && (
                   <div className="space-y-3 bg-black/40 p-3 rounded-lg border border-slate-800 mt-2 animate-fade-in">
                       <p className="text-[10px] text-slate-500">
                         If you don&apos;t have environment variables set, paste your Supabase keys here. 
                       </p>
                       <input placeholder="Project URL" className="w-full p-2 bg-slate-900 border border-slate-700 rounded text-xs text-white" value={sbUrl} onChange={e => setSbUrl(e.target.value)} />
                       <input placeholder="Anon Public Key" className="w-full p-2 bg-slate-900 border border-slate-700 rounded text-xs text-white" value={sbKey} onChange={e => setSbKey(e.target.value)} />
                       <Button onClick={handleSaveConfig} className="w-full text-xs">Save Configuration</Button>
                   </div>
               )}
           </div>

        </div>
      </div>
    </div>
  );
};
