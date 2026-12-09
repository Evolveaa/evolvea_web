import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Chevron, Ic } from "@/components/ios/ui";
import { DeleteChildData } from "@/components/parent/PrivacyData";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { getActiveChild } from "@/lib/data/parent";
import { CONTACT_EMAIL } from "@/lib/trust";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2.ios");
  return { title: `${t("myData")} · Evolvea` };
}

/**
 * Moje údaje: what is stored in one calm line ("Údaje sú uložené v EÚ. Vymazať ich môžete kedykoľvek"), the full privacy
 * policy, the contact and, in its own group, the red "Vymazať údaje dieťaťa". (The whole account is deleted from Profil.)
 */
export default async function PrivacyPage() {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;
  const [tp, tv] = await Promise.all([getTranslations("evParent"), getTranslations("evV2")]);

  return (
    <div className="ap-page ap-page--tabs">
      <div className="ap-top" />
      <nav className="ap-nav" aria-label={tp("back.profile")}>
        <Link href="/app/profile" className="ap-back">
          <Ic.chevL />
          {tp("back.profile")}
        </Link>
      </nav>
      <h1 className="ap-large" style={{ padding: "4px 4px 8px" }}>
        {tv("ios.myData")}
      </h1>
      <p className="ap-body ap-sec" style={{ padding: "0 4px" }}>
        {tv("method.privacyLine")}
      </p>

      <div className="ap-sp" />
      <div className="ap-group">
        <Link href="/sukromie" className="ap-row">
          <span className="ap-grow">{tp("profile.privacyPolicy")}</span>
          <Chevron />
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="ap-row">
          <span className="ap-grow">{tv("trust.contact")}</span>
          <span className="ap-val">{CONTACT_EMAIL}</span>
        </a>
      </div>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tp("profile.yourData")}</h2>
      <div className="ap-group">
        <DeleteChildData childId={child.id} childName={child.first_name} />
      </div>
      <p className="ap-gf">{tv("ios.deleteChildFoot")}</p>
    </div>
  );
}
