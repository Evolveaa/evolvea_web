import "server-only";
import { headers } from "next/headers";
import { BILLING_ENABLED, canPractiseWith, type SubscriptionRow } from "@/lib/billing";

/**
 * Billing as THIS request sees it. The iOS/Android app (user agent "EvolveaApp") renders the live site, so turning
 * EVOLVEA_BILLING on for the web must never put a checkout, price, trial note or paywall redirect into the app
 * (App Store 3.1.1): inside the app billing is always off and every family may practise.
 */
export async function billingOn(): Promise<boolean> {
  if (!BILLING_ENABLED) return false;
  const ua = (await headers()).get("user-agent") ?? "";
  return !ua.includes("EvolveaApp");
}

/** May the family practise right now, for this request? */
export async function canPractiseHere(sub: SubscriptionRow | null | undefined): Promise<boolean> {
  return canPractiseWith(await billingOn(), sub);
}
