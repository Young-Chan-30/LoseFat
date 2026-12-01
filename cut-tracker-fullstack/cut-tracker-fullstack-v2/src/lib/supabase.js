import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const url = rawUrl.startsWith('http') ? rawUrl : '';
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('your-project-id'));

export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null;
