import { createClient } from "@supabase/supabase-js";

/**
 * Daily Vercel cron (vercel.json → crons). Supabase pauses a free project after
 * about a week without database traffic, which takes the whole app down (this
 * happened in Dec 2026). One tiny read through PostgREST keeps it awake.
 * Read-only, no user data: a head-count that RLS answers for an anonymous caller.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return Response.json({ ok: false, error: "supabase env missing" }, { status: 500 });

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await supabase.from("exercises").select("id", { count: "exact", head: true });
  return Response.json({ ok: !error, at: new Date().toISOString() }, { status: error ? 502 : 200, headers: { "Cache-Control": "no-store" } });
}
