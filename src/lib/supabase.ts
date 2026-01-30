
import { createClient } from '@supabase/supabase-js';

// Supabase configuration - ONLY for authentication
// Video data and metadata are stored in Coordinator, not Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://flfzdjwxmkrnqxzeyheq.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Ee2D3nxSSycSSQD0mJH5sw_20hUE4fF';

// Only create client if credentials are provided
export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Helper function to check if Supabase is configured
export const isSupabaseConfigured = () => {
  return supabaseUrl !== '' && supabaseAnonKey !== '';
};
