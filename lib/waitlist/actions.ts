"use server";

import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import { waitlistClient } from "./client";
import { asLocale, isDry, joinCore, type JoinInput, type JoinResult, type RpcFn } from "./core";

/** In-memory per-IP throttle (per server instance; see allow() in core.ts). */
const throttleStore = new Map<string, number[]>();
let warned = false;
function warnDryOnce() {
  if (warned) return;
  warned = true;
  console.warn("[waitlist] EVOLVEA_WAITLIST_DRY is on: sign-ups are NOT stored");
}

/**
 * Join the parents' waiting list. Called once, from the second step of the form
 * ("Uložiť" with age + interests, or "Preskočiť" with the e-mail only) — the
 * database function is idempotent per e-mail and never updates an entry, so the
 * choices are collected in the browser first.
 *
 * Uses the publishable key through a cookieless anon client (lib/waitlist/client.ts); the database
 * function (public.join_waitlist, SECURITY DEFINER) is the only way in.
 * EVOLVEA_WAITLIST_DRY=1 answers {status:'joined', code:'demo1234'} without
 * touching the database (QA / local development).
 */
export async function joinWaitlist(input: JoinInput): Promise<JoinResult> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "";
  const locale = asLocale(await getLocale());
  const dry = isDry(process.env);
  if (dry) warnDryOnce();

  let rpc: RpcFn = async () => ({ data: null, error: { message: "no client" } });
  if (!dry) {
    const supabase = waitlistClient();
    rpc = (fn, args) => (supabase as unknown as { rpc: RpcFn }).rpc(fn, args);
  }
  return joinCore(input, { rpc, locale, ip, store: throttleStore, now: Date.now(), dry });
}
