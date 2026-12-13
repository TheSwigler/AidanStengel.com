// Public settings for the Kitchen app. None of these are secrets: the anon key is
// meant to be public, and row level security in Supabase protects the data.
// Leave them empty to run in demo mode (data stays in this browser, no recipe reader).
export const SUPABASE_URL = "";      // e.g. "https://abcdxyz.supabase.co"
export const SUPABASE_ANON_KEY = ""; // Supabase: Project Settings > API > anon public
export const API_URL = "";           // your Worker, e.g. "https://kitchen-api.yourname.workers.dev"
