import { NavBack } from "@/components/ios/NavBack";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { External } from "@/components/ios/ui";
import { DeleteAccount } from "@/components/parent/PrivacyData";
import { ContactRow } from "@/components/parent/ContactRow";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { getActiveChild, getRecentSessions } from "@/lib/data/parent";
import { getSessionProfile } from "@/lib/data/user";
import { parseConversationDetail } from "@/lib/conversation/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2.ios");
  return { title: `${t("myData")} · Evolvea` };
}

/** non-production only: `?sheet=delete-account|deleted` opens the account-deletion sheet (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";

/**
 * Moje údaje: what is stored (three static rows), the privacy policy and the contact. Deleting lives where a parent
 * looks for it: the child in "Upraviť dieťa", the account at the very bottom here, away from the everyday rows.
 */
export default async function PrivacyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { child } = await getActiveChild();
  const session = await getSessionProfile();
  if (!child) return <RedeemScreen />;
  const sp = isDev ? await searchParams : {};
  const sheet = typeof sp.sheet === "string" ? sp.sheet : undefined;
  const preview = sheet === "delete-account" || sheet === "deleted" ? sheet : undefined;
  const [tp, tv, sessions] = await Promise.all([getTranslations("evParent"), getTranslations("evV2"), getRecentSessions(child.id, 3650)]);
  const records = sessions.filter((s) => parseConversationDetail(s.detail)).length;

  return (
    <div className="ap-page ap-page--tabs">
      <NavBack href="/app/profile" label={tp("back.profile")} title={tv("ios.myData")} />
      <h1 className="ap-large ap-page-title">
        {tv("ios.myData")}
      </h1>
      <p className="ap-body ap-sec ap-lede-line">
        {tv("method.privacyLine")}
      </p>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("ios.dataStored")}</h2>
      <div className="ap-group">
        <div className="ap-row ap-row--static">
          <span className="ap-grow">{tv("ios.dataChild")}</span>
        </div>
        <div className="ap-row ap-row--static">
          <span className="ap-grow">{tv("ios.dataAnswers")}</span>
          <span className="ap-val">{records}</span>
        </div>
        <div className="ap-row ap-row--static">
          <span className="ap-grow">{tv("ios.dataEmail")}</span>
          {session && <span className="ap-val" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.user.email}</span>}
        </div>
      </div>

      <div className="ap-sp" />
      <div className="ap-group">
        <Link href="/sukromie" className="ap-row">
          <span className="ap-grow">{tp("profile.privacyPolicy")}</span>
          <External />
        </Link>
        <ContactRow label={tv("trust.contactRow")} value />
      </div>

      <div className="ap-sp" />
      <div className="ap-group">
        <DeleteAccount preview={preview} />
      </div>
      <p className="ap-gf">{tp("profile.acct.irreversible")}</p>
    </div>
  );
}
