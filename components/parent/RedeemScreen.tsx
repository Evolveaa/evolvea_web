import { Onboarding } from "@/components/onboarding/Onboarding";
import { THERAPIST_ENABLED } from "@/lib/therapist";

/**
 * A signed-in parent without any child (Design v2 SPEC §4 Onboarding): the 3-step intro that ends in creating the
 * child. "Mám kód od logopéda" (the therapist's code creates the child) exists only with the therapist features on
 * (lib/therapist.ts). Every parent page renders this while `getActiveChild()` is empty; the parent layout already
 * hides the tab bar for it (`bare`).
 */
export async function RedeemScreen() {
  return <Onboarding therapistCode={THERAPIST_ENABLED} />;
}
