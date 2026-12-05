import { waitlistClient } from "./client";
import { isDry } from "./core";

/**
 * How many families are on the list (public.waitlist_count()). The homepage
 * shows the number only above WAITLIST_COUNT_THRESHOLD, so a failure or a
 * missing value simply means "show nothing". Cached for a minute per server
 * instance. EVOLVEA_WAITLIST_DRY=1 never calls the database; for QA,
 * EVOLVEA_WAITLIST_DRY_COUNT=<n> fakes a number. Both are ignored when VERCEL_ENV=production.
 */
let cache: { at: number; value: number | null } | null = null;
const TTL = 60_000;

export async function waitlistCount(): Promise<number | null> {
  if (isDry(process.env)) {
    const n = Number(process.env.EVOLVEA_WAITLIST_DRY_COUNT);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const now = Date.now();
  if (cache && now - cache.at < TTL) return cache.value;
  let value: number | null = null;
  try {
    const supabase = waitlistClient();
    const { data, error } = await (supabase as unknown as {
      rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }>;
    }).rpc("waitlist_count");
    if (!error && typeof data === "number" && Number.isFinite(data)) value = data;
  } catch {
    value = null;
  }
  cache = { at: now, value };
  return value;
}
