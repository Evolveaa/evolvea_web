import { Onboarding } from "@/components/onboarding/Onboarding";

/**
 * A signed-in parent without any child (Design v2 SPEC §4 Onboarding): the 3-step intro that ends in creating the
 * child, with "Mám kód od logopéda" as the secondary path. Every parent page renders this while `getActiveChild()`
 * is empty; the parent layout already hides the tab bar for it (`bare`).
 */
export async function RedeemScreen() {
  return <Onboarding />;
}
