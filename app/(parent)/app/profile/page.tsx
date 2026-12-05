import "@/styles/ds/screens/profile-v2.css";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import pkg from "@/package.json";
import { Card } from "@/components/v2/Card";
import { DisplayTitle, SectionLabel } from "@/components/v2/Type";
import { PrivacyTiles } from "@/components/v2/PrivacyTiles";
import { ProfileAccount, type AccountPreview } from "@/components/parent/ProfileAccount";
import { ProfileChild } from "@/components/parent/ProfileChild";
import { ProfileConnect, type ConnectPreview } from "@/components/parent/ProfileConnect";
import { ProfileRow } from "@/components/parent/ProfileRow";
import { ProfileSettings } from "@/components/parent/ProfileSettings";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { ProfileTherapistCard } from "@/components/parent/TherapistCard";
import { accessState } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { childAge } from "@/lib/conversation/age";
import { getConversationProgress } from "@/lib/data/conversation";
import { getThread } from "@/lib/data/messages";
import { getActiveChild, getActivePlan, getSubscription } from "@/lib/data/parent";
import { getUnreadCountForChild } from "@/lib/data/unread";
import { getSessionProfile } from "@/lib/data/user";
import { birthYearOptions } from "@/lib/parent/avatar";
import { kidOptions, therapistNamesFor } from "@/lib/parent/data";
import { loadConversationAbout } from "@/lib/conversation/content";
import { METHOD_HREF } from "@/lib/v2/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.profile");
  return { title: `${t("title")} · Evolvea` };
}

/** non-production only: `?preview=therapist|none|kids` forces the therapist state, `?sheet=` opens a sheet (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";
type Sheet = "connect" | "connect-error" | "connect-done" | "edit" | "add" | "delete-account" | "deleted";

/**
 * Profil (Design v2 SPEC §4, owner rules B2C): the child card, then EITHER the therapist card (a speech therapist is
 * optional and connected by a code) OR one quiet "connect" card, the three privacy tiles, settings, "Ako to funguje"
 * and the account box. Without a therapist nothing else about therapists shows. No trial, price or checkout.
 */
export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getSessionProfile();
  const { child, children } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const sp = isDev ? await searchParams : {};
  const preview = typeof sp.preview === "string" ? sp.preview : undefined;
  const sheet = (typeof sp.sheet === "string" ? sp.sheet : undefined) as Sheet | undefined;

  const billing = await billingOn();
  const [t, tp, format, therapists, unread, plan, thread, progress, sub, about] = await Promise.all([
    getTranslations("evV2"),
    getTranslations("evParent"),
    getFormatter(),
    therapistNamesFor([child]),
    child.therapist_id ? getUnreadCountForChild(child.id, session.profile.id) : Promise.resolve(0),
    child.therapist_id ? getActivePlan(child.id) : Promise.resolve(null),
    child.therapist_id ? getThread(child.id) : Promise.resolve([]),
    getConversationProgress(child.id),
    billing ? getSubscription(child.id) : Promise.resolve(null),
    getLocale().then(loadConversationAbout),
  ]);
  let kids = children.length > 1 || preview === "kids" ? await kidOptions(children) : [];
  if (preview === "kids") kids = [...kids, { id: "preview-2", name: "Anka", meta: "5 rokov", avatar: "a3" }];
  const now = new Date();
  const age = childAge(child.birth_year, now);
  /* distinct finished conversations: the same number as the Pokrok title, sphere and map */
  const conversations = progress.size;
  const year = Number(now.toLocaleDateString("en-US", { timeZone: "Europe/Bratislava", year: "numeric" }));
  const day = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "numeric", timeZone: "Europe/Bratislava" });

  // the therapist, real or (non-production) previewed
  let therapist: { name: string; since: string | null; note: string | null; unread: number; planHref: string | null } | null = null;
  const realName = child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  if (preview === "therapist") {
    therapist = { name: "Mgr. Jana Kováčová", since: "12. 11.", note: "Super, že ste skúsili hlásku R. Zajtra pridám ešte jedno cvičenie.", unread: 2, planHref: "/app/plan" };
  } else if (preview !== "none" && child.therapist_id && realName) {
    const welcome = thread.find((m) => m.kind === "system");
    const lastNote = [...thread].reverse().find((m) => m.kind !== "system" && m.sender_id !== session.profile.id && m.body.trim());
    therapist = {
      name: realName,
      since: welcome ? day(welcome.created_at) : null,
      note: lastNote ? lastNote.body.trim() : null,
      unread,
      planHref: plan ? "/app/plan" : null,
    };
  }

  const voice = { show: !!therapist || !!child.speech_consent_at, on: !!child.speech_consent_at };
  const state = sub ? accessState(sub, now) : null;
  const connectPreview: ConnectPreview | undefined =
    sheet === "connect" ? "open" : sheet === "connect-error" ? "error" : sheet === "connect-done" ? "done" : undefined;
  const accountPreview: AccountPreview | undefined = sheet === "add" || sheet === "delete-account" || sheet === "deleted" ? sheet : undefined;

  return (
    <div className="v2-pf">
      <header className="v2-pf-head">
        <DisplayTitle size="l" as="h1">
          {tp("profile.familyTitle")}
        </DisplayTitle>
      </header>
      <div className="v2-pf-cols">
        <div className="v2-pf-col">
          <ProfileChild
            child={{ id: child.id, name: child.first_name, avatar: child.avatar, birthYear: child.birth_year }}
            ageText={age === null ? null : tp("child.age", { n: age })}
            years={birthYearOptions(year, child.birth_year)}
            conversations={conversations}
            kids={kids}
            preview={sheet === "edit"}
          />
          <ProfileConnect
            childId={child.id}
            childName={child.first_name}
            preview={connectPreview}
            connected={
              therapist ? (
                <ProfileTherapistCard name={therapist.name} since={therapist.since} note={therapist.note} unread={therapist.unread} planHref={therapist.planHref} />
              ) : null
            }
          />
          <PrivacyTiles />
        </div>
        <div className="v2-pf-col">
          <ProfileSettings childId={child.id} voice={voice} />
          <Card as="section" tone="default" className="v2-pf-card" aria-label={tp("profile.aboutMethod")}>
            <ProfileRow
              icon="star"
              tint
              href={METHOD_HREF}
              label={t("nav.method")}
              caption={t("nav.methodSources", { n: about.references.length })}
              labelId="pf-method-l"
            />
          </Card>
          <ProfileAccount
            childId={child.id}
            childName={child.first_name}
            canCancel={billing && state === "active"}
            preview={accountPreview}
          />
          <p className="v2-cap v2-pf-foot">
            {tp("profile.disclaimer")} {tp("profile.version", { version: pkg.version })}
          </p>
        </div>
      </div>
    </div>
  );
}
