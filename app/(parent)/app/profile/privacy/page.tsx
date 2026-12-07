import "@/styles/ds/screens/profile-v2.css";
import "@/styles/ds/screens/about.css";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PrivacyData } from "@/components/parent/PrivacyData";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { DisplayTitle, V2Icon } from "@/components/v2";
import { getActiveChild } from "@/lib/data/parent";
import { THERAPIST_ENABLED } from "@/lib/therapist";
import { CONTACT_EMAIL } from "@/lib/trust";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.profile");
  return { title: `${t("privacy")} · Evolvea` };
}

/** non-production only: `?sheet=delete-account|deleted` opens the account-deletion sheet (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";

/**
 * Súkromie a údaje (B2C): what is stored in one calm line, the full privacy policy (/sukromie), the contact, and under
 * "Vaše údaje" the two deletions (the child's data, the whole account) that used to sit as red rows on Profil.
 */
export default async function PrivacyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;
  const [tp, tv] = await Promise.all([getTranslations("evParent"), getTranslations("evV2")]);
  const sp = isDev ? await searchParams : {};
  const sheet = typeof sp.sheet === "string" ? sp.sheet : undefined;
  const preview = sheet === "delete-account" || sheet === "deleted" ? sheet : undefined;

  return (
    <article className="v2-m v2-priv">
      <Link href="/app/profile" className="v2-link v2-m-back">
        <V2Icon name="arrowL" size="s" />
        {tp("back.profile")}
      </Link>
      <header className="v2-priv__head">
        <DisplayTitle size="l" as="h1">
          {tp("profile.privacy")}
        </DisplayTitle>
        <p className="v2-body">{tv("method.privacyLine")}</p>
      </header>

      <ul className="v2-priv__links">
        <li>
          <Link href="/sukromie" className="v2-link">
            {tp("profile.privacyPolicy")}
            <V2Icon name="chevR" size="xs" />
          </Link>
        </li>
        <li>
          <span className="v2-small">
            {tv("trust.contact")}{" "}
            <a className="v2-link v2-who-block__mail" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </span>
        </li>
      </ul>

      <PrivacyData childId={child.id} childName={child.first_name} therapist={THERAPIST_ENABLED} preview={preview} />
    </article>
  );
}
