import type { Database } from "@/lib/database.types";

export type SubscriptionRow = Database["public"]["Tables"]["subscriptions"]["Row"];

/** Monthly price a family pays (EUR). */
export const MONTHLY_PRICE_EUR = 9.9;
/** Therapist share per active family. */
export const COMMISSION_RATE = 0.3;
export const COMMISSION_PER_FAMILY_EUR =
  Math.round(MONTHLY_PRICE_EUR * COMMISSION_RATE * 100) / 100;
export const TRIAL_DAYS = 14;

/**
 * Billing is paused: no trial, price, lock, checkout or commission is shown
 * anywhere and every family may practise. Server-side only; set
 * EVOLVEA_BILLING=on (and redeploy) to turn the subscription model back on.
 * The native app never shows any of it, even then: use billingOn()/canPractiseHere() from lib/billing-server.ts
 * (they also check the EvolveaApp user agent) instead of reading this flag in a request path (App Store 3.1.1).
 */
export const BILLING_ENABLED = billingEnabledFrom(process.env.EVOLVEA_BILLING);

/** Strict parse of the flag: only the exact value "on" enables billing. */
export function billingEnabledFrom(value: string | undefined): boolean {
  return value === "on";
}

export type AccessState = "active" | "trial" | "expired" | "canceled" | "none";

export function accessState(sub: SubscriptionRow | null | undefined, now = new Date()): AccessState {
  if (!sub) return "none";
  if (sub.status === "active") return "active";
  if (sub.status === "canceled") return "canceled";
  return new Date(sub.trial_ends_at) > now ? "trial" : "expired";
}

/** May the family still practise? Trial and paid both count. */
export function hasAccess(sub: SubscriptionRow | null | undefined, now = new Date()): boolean {
  const state = accessState(sub, now);
  return state === "active" || state === "trial";
}

/** Pure core of canPractise: the flag is a parameter so it can be tested. */
export function canPractiseWith(
  billingEnabled: boolean,
  sub: SubscriptionRow | null | undefined,
  now = new Date(),
): boolean {
  return !billingEnabled || hasAccess(sub, now);
}

/** May the family practise right now? Everyone may while billing is paused. */
export function canPractise(sub: SubscriptionRow | null | undefined, now = new Date()): boolean {
  return canPractiseWith(BILLING_ENABLED, sub, now);
}

export function trialDaysLeft(sub: SubscriptionRow, now = new Date()): number {
  return Math.max(
    0,
    Math.ceil((new Date(sub.trial_ends_at).getTime() - now.getTime()) / 86_400_000),
  );
}
