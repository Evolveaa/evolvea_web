import { createClient } from "@supabase/supabase-js";

/**
 * Cookieless anon client for the two public waiting-list functions (both are granted to anon).
 * Deliberately not the cookie-bound server client: that one would refresh a visitor's auth session
 * during a server render, where the rotated token cannot be written back.
 */
export function waitlistClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
