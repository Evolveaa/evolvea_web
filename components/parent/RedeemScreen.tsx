import { getTranslations } from "next-intl/server";
import RedeemInviteForm from "@/components/app/RedeemInviteForm";
import { signOutAction } from "@/lib/auth/actions";

/**
 * First login without a linked child (DESIGN-WEB §3.5, mockup g): onboarding
 * frame without the tab bar — "Odhlásiť sa" top right, wordmark, title, lede,
 * invite-code field, note, docked "Prepojiť dieťa".
 */
export async function RedeemScreen() {
  const t = await getTranslations("ev");
  return (
    <div className="l-screen pa-redeem">
      <div className="pa-redeem__top">
        <form action={signOutAction}>
          <button type="submit" className="link pa-redeem__signout">
            {t("common.signOut")}
          </button>
        </form>
      </div>
      <RedeemInviteForm variant="screen" />
    </div>
  );
}
