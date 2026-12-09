import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import pkg from "@/package.json";
import { LargeTitle } from "@/components/ios/LargeTitle";
import { Chevron } from "@/components/ios/ui";
import { ProfileAccount } from "@/components/parent/ProfileAccount";
import { ProfileChild } from "@/components/parent/ProfileChild";
import { DeleteAccount } from "@/components/parent/PrivacyData";
import { ProfileSettings } from "@/components/parent/ProfileSettings";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { accessState } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { childAge } from "@/lib/conversation/age";
import { getActiveChild, getSubscription } from "@/lib/data/parent";
import { getSessionProfile } from "@/lib/data/user";
import { VOICE_ENABLED } from "@/lib/voice";
import { CONTACT_EMAIL } from "@/lib/trust";
import { METHOD_HREF, PRIVACY_HREF } from "@/lib/v2/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.profile");
  return { title: `${t("title")} · Evolvea` };
}

/** non-production only: `?sheet=delete-account|deleted` opens the account-deletion sheet (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";

/**
 * Profil: plain rows only, in inset groups: the child (and "Pridať ďalšie dieťa"), Nastavenia (Jazyk, Vzhľad, Veľkosť
 * textu), Pomoc (Ako rozhovory fungujú, Napísať nám), Súkromie (Moje údaje, Vymazať účet a údaje), the red Odhlásiť sa,
 * the e-mail and the version. No colour, no icons, no counts. B2C: nothing about therapists, no trial, price or checkout.
 */
export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getSessionProfile();
  const { child } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const sp = isDev ? await searchParams : {};
  const sheet = typeof sp.sheet === "string" ? sp.sheet : undefined;
  const preview = sheet === "delete-account" || sheet === "deleted" ? sheet : undefined;

  const billing = await billingOn();
  const [t, tp, tv, sub] = await Promise.all([
    getTranslations("evV2"),
    getTranslations("evParent"),
    getTranslations("ev"),
    billing ? getSubscription(child.id) : Promise.resolve(null),
  ]);
  const age = childAge(child.birth_year);
  const state = sub ? accessState(sub, new Date()) : null;
  const voice = { show: VOICE_ENABLED && !!child.speech_consent_at, on: !!child.speech_consent_at };

  return (
    <div className="ap-page ap-page--tabs">
      <LargeTitle title={tv("tabs.profile")} />
      <div style={{ paddingTop: 12 }}>
        <ProfileChild
          child={{ id: child.id, name: child.first_name, avatar: child.avatar, birthYear: child.birth_year }}
          ageText={age === null ? null : tp("child.age", { n: age })}
        />

        <div className="ap-sp" />
        <h2 className="ap-gh">{t("ios.settings")}</h2>
        <div className="ap-group">
          <ProfileSettings childId={child.id} voice={voice} />
        </div>

        <div className="ap-sp" />
        <h2 className="ap-gh">{t("ios.help")}</h2>
        <div className="ap-group">
          <Link href={METHOD_HREF} className="ap-row">
            <span className="ap-grow">{t("nav.methodLink")}</span>
            <Chevron />
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="ap-row">
            <span className="ap-grow">{t("ios.writeUs")}</span>
            <Chevron />
          </a>
        </div>

        <div className="ap-sp" />
        <h2 className="ap-gh">{t("ios.privacy")}</h2>
        <div className="ap-group">
          <Link href={PRIVACY_HREF} className="ap-row">
            <span className="ap-grow">{t("ios.myData")}</span>
            <Chevron />
          </Link>
          <DeleteAccount preview={preview} />
        </div>
        <p className="ap-gf">{t("ios.euStored")}</p>

        <div className="ap-sp" />
        <ProfileAccount childId={child.id} canCancel={billing && state === "active"} />
        <p className="ap-gf ap-center" style={{ paddingTop: 10 }}>
          {session.user.email}
          <br />
          {tp("profile.version", { version: pkg.version })}
        </p>
      </div>
    </div>
  );
}
