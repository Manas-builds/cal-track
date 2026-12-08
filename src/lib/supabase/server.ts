import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Publishable key (sb_publishable_…); the legacy anon key also works.
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && SUPABASE_KEY);

/** Server client for Route Handlers. Returns null in demo mode. */
export async function createSupabaseServer() {
  if (!supabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, SUPABASE_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a context that can't set cookies; the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Returns the signed-in user id, "demo" in demo mode, or null when signed out. */
export async function requireUserId(): Promise<string | null> {
  const supabase = await createSupabaseServer();
  if (!supabase) return "demo";
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}
