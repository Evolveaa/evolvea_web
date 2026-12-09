import { Onboarding } from "@/components/onboarding/Onboarding";

/**
 * A signed-in parent without any child: the two-screen onboarding that ends in creating the child. Every parent page
 * renders this while `getActiveChild()` is empty; the parent layout already hides the tab bar for it (`bare`).
 */
export async function RedeemScreen() {
  return <Onboarding />;
}
