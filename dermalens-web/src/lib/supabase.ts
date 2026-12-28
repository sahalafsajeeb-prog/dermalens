import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser client. The publishable key is meant to be public; row level security protects the data.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const accountsEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;

/** Null until the project's Supabase keys are set (see .env.example). */
export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { storageKey: "dermalens.session.v1", detectSessionInUrl: false } });
  return client;
}
