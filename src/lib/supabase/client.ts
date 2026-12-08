"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Publishable key (sb_publishable_…); the legacy anon key also works.
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;

/** Browser client, or null when Supabase env vars aren't set (demo mode). */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  if (!client) {
    client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, SUPABASE_KEY!);
  }
  return client;
}
