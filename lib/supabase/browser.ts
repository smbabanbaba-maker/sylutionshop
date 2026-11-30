import { createBrowserClient } from "@supabase/ssr";
export function getSupabaseBrowserClient() {
  const url=(process.env.NEXT_PUBLIC_SYBANO_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key=(process.env.NEXT_PUBLIC_SYBANO_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if(!url || !key) throw new Error("SYBANO secure account service is not configured.");
  return createBrowserClient(url,key);
}
