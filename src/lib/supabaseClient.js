import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.REACT_APP_SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  import.meta.env.REACT_APP_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase env vars. Add REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY to `.env` (or VITE_ equivalents), then restart the dev server."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
