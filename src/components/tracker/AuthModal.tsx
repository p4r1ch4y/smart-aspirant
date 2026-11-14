
import React, { useState } from 'react';
import { getClient } from '@/services/supabase';
import { Button } from './Button';

interface Props {
  onLoginSuccess: (email: string) => void;
  onClose: () => void;
}

export const AuthModal: React.FC<Props> = ({ onLoginSuccess, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = getClient();

  const handleAuth = async () => {
    if (!supabase) {
      setError("Database Connection Error: Please configure Supabase in Settings first.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
      }
      onLoginSuccess(email);
    } catch (e: unknown) {
      setError((e instanceof Error && e.message) || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm border border-slate-800 overflow-hidden">
        <div className="p-6 bg-gradient-to-br from-indigo-900/50 to-slate-900 border-b border-slate-800">
          <h2 className="text-xl font-bold text-slate-100 text-center">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-slate-400 text-sm text-center mt-1">
            {isLogin ? 'Sync your study progress' : 'Start your adaptive journey'}
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-900/20 text-rose-400 p-3 rounded-lg text-xs border border-rose-900/50">
              {error}
            </div>
          )}
          
          {!supabase && (
             <div className="bg-amber-900/20 text-amber-400 p-3 rounded-lg text-xs border border-amber-900/50">
                Wait! You haven&apos;t connected a database yet. You can use the app as a guest, but to log in, you need to configure the database in Settings.
             </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
            <input 
              type="email" 
              className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="student@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Password</label>
            <input 
              type="password" 
              className="w-full p-3 bg-slate-950 border border-slate-700 rounded-lg text-slate-100 focus:ring-2 focus:ring-indigo-500 outline-none"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button onClick={handleAuth} isLoading={loading} className="w-full mt-2" disabled={!supabase}>
            {isLogin ? 'Log In' : 'Sign Up'}
          </Button>

          <div className="text-center pt-2">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-slate-500 hover:text-indigo-400 transition-colors"
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
            </button>
          </div>
        </div>
        
        <div className="p-4 border-t border-slate-800 text-center">
            <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-300">Cancel</button>
        </div>
      </div>
    </div>
  );
};
