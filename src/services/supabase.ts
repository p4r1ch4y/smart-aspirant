
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppState } from '@/types/tracker';

let supabase: SupabaseClient | null = null;

const STORAGE_KEY_URL = 'gemini_planner_sb_url';
const STORAGE_KEY_KEY = 'gemini_planner_sb_key';

export const getSupabaseConfig = () => {
  if (typeof window === 'undefined') return { url: '', key: '', type: 'NONE' };

  // 1. Try Environment Variables (Best for production)
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (envUrl && envKey) {
    return { url: envUrl, key: envKey, type: 'ENV' };
  }

  // 2. Fallback to Local Storage (For hackathon/demo flexibility)
  return {
    url: localStorage.getItem(STORAGE_KEY_URL) || '',
    key: localStorage.getItem(STORAGE_KEY_KEY) || '',
    type: 'LOCAL'
  };
};

export const saveSupabaseConfig = (url: string, key: string) => {
  if (typeof window === 'undefined') return false;

  localStorage.setItem(STORAGE_KEY_URL, url);
  localStorage.setItem(STORAGE_KEY_KEY, key);

  if (url && key) {
    try {
      supabase = createClient(url, key);
      return true;
    } catch (e) {
      console.error("Invalid Supabase config");
      return false;
    }
  }
  return false;
};

export const getClient = () => {
  if (!supabase && typeof window !== 'undefined') {
    const config = getSupabaseConfig();
    if (config.url && config.key) {
      try {
        supabase = createClient(config.url, config.key);
      } catch (e) {
        console.warn("Failed to init supabase", e);
      }
    }
  }
  return supabase;
};

export const syncUserData = async (state: AppState) => {
  const client = getClient();
  if (!client || !state.userProfile?.email) return { error: "Not logged in" };

  // @ts-ignore
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { error: "No user session" };

  const payload = {
    user_id: user.id,
    data: state,
    updated_at: new Date().toISOString()
  };

  const { error } = await client
    .from('user_data')
    .upsert(payload, { onConflict: 'user_id' });

  return { error };
};

export const fetchUserData = async (): Promise<{ data: AppState | null, error: any }> => {
  const client = getClient();
  if (!client) return { data: null, error: "Supabase not configured" };

  // @ts-ignore
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { data: null, error: "No user session" };

  const { data, error } = await client
    .from('user_data')
    .select('data')
    .eq('user_id', user.id)
    .single();

  if (error) return { data: null, error };
  return { data: data?.data as AppState, error: null };
};
