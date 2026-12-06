import "@/styles/ds/screens/profile-v2.css";
import { VOICE_ENABLED } from "@/lib/voice";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import pkg from "@/package.json";
import { Card } from "@/components/v2/Card";
import { DisplayTitle } from "@/components/v2/Type";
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
import { parseConversationDetail } from "@/lib/conversation/session";
import { getConversationProgress, getConversationRows } from "@/lib/data/conversation";
import { getThread } from "@/lib/data/messages";
import { getActiveChild, getActivePlan, getRecentSessions, getSubscription } from "@/lib/data/parent";
import { getUnreadCountForChild } from "@/lib/data/unread";
import { getSessionProfile } from "@/lib/data/user";
import { kidOptions, therapistNamesFor } from "@/lib/parent/data";
import { THERAPIST_ENABLED } from "@/lib/therapist";
import { METHOD_HREF } from "@/lib/v2/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.profile");
  return { title: `${t("title")} · Evolvea` };
}

/** non-production only: `?preview=therapist|none|kids` forces the therapist state, `?sheet=` opens a sheet (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";
type Sheet = "connect" | "connect-error" | "connect-done" | "edit" | "add" | "delete-account" | "deleted";

/**
 * Profil (B2C): the child (name, age, avatar; "Pridať ďalšie dieťa"), settings (look, text size, language), help
 * ("Ako to funguje", "Súkromie a údaje") and the account (sign out, delete). Nothing about therapists unless
 * EVOLVEA_THERAPIST=on (lib/therapist.ts): then the therapist card or the "connect by code" card sits under the child.
 * No trial, price or checkout.
 */
export default async function ProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await getSessionProfile();
  const { child, children } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const sp = isDev ? await searchParams : {};
  const preview = typeof sp.preview === "string" ? sp.preview : undefined;
  const sheet = (typeof sp.sheet === "string" ? sp.sheet : undefined) as Sheet | undefined;

  const withTherapist = THERAPIST_ENABLED;
  const billing = await billingOn();
  const [t, tp, format, therapists, unread, plan, thread, progress, sub, sessions, convRows] = await Promise.all([
    getTranslations("evV2"),
    getTranslations("evParent"),
    getFormatter(),
    withTherapist ? therapistNamesFor([child]) : Promise.resolve(new Map<string, string>()),
    withTherapist && child.therapist_id ? getUnreadCountForChild(child.id, session.profile.id) : Promise.resolve(0),
    withTherapist && child.therapist_id ? getActivePlan(child.id) : Promise.resolve(null),
    withTherapist && child.therapist_id ? getThread(child.id) : Promise.resolve([]),
    getConversationProgress(child.id),
    billing ? getSubscription(child.id) : Promise.resolve(null),
    getRecentSessions(child.id, 3650),
    getConversationRows(),
  ]);
  let kids = children.length > 1 || preview === "kids" ? await kidOptions(children) : [];
  if (preview === "kids") kids = [...kids, { id: "preview-2", name: "Anka", meta: "5 rokov", avatar: "a3" }];
  const now = new Date();
  const age = childAge(child.birth_year, now);
  /* distinct finished conversations and distinct finished plan exercises: the same numbers as the Pokrok title */
  const conversations = progress.size;
  const convIds = new Set([...convRows.values()].map((r) => r.id));
  const exercises = !withTherapist ? 0 : new Set(
    sessions.filter((s) => !convIds.has(s.exercise_id) && parseConversationDetail(s.detail) === null).map((s) => s.exercise_id),
  ).size;
  const day = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" });

  // the therapist, real or (non-production) previewed
  let therapist: { name: string; since: string | null; unread: number; planHref: string | null } | null = null;
  const realName = child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  if (!withTherapist) {
    therapist = null;
  } else if (preview === "therapist") {
    therapist = { name: "Mgr. Jana Kováčová", since: day(new Date(now.getTime() - 24 * 86_400_000).toISOString()), unread: 2, planHref: "/app/plan" };
  } else if (preview !== "none" && child.therapist_id && realName) {
    const welcome = thread.find(
      (m) => m.kind === "system" && !!m.meta && typeof m.meta === "object" && !Array.isArray(m.meta) && m.meta.event === "welcome",
    );
    therapist = {
      name: realName,
      since: welcome ? day(welcome.created_at) : null,
      unread,
      planHref: plan ? "/app/plan" : null,
    };
  }

  const voice = { show: VOICE_ENABLED && (!!therapist || !!child.speech_consent_at), on: !!child.speech_consent_at };
  const state = sub ? accessState(sub, now) : null;
  const connectPreview: ConnectPreview | undefined =
    sheet === "connect" ? "open" : sheet === "connect-error" ? "error" : sheet === "connect-done" ? "done" : undefined;
  const accountPreview: AccountPreview | undefined = sheet === "delete-account" || sheet === "deleted" ? sheet : undefined;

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
            conversations={conversations}
            exercises={exercises}
            kids={kids}
            preview={sheet === "edit" || sheet === "add" ? sheet : undefined}
          />
          {withTherapist && (
            <ProfileConnect
              childId={child.id}
              childName={child.first_name}
              preview={connectPreview}
              connected={
                therapist ? (
                  <ProfileTherapistCard name={therapist.name} since={therapist.since} unread={therapist.unread} planHref={therapist.planHref} />
                ) : null
              }
            />
          )}
        </div>
        <div className="v2-pf-col">
          <ProfileSettings childId={child.id} voice={voice} />
          <Card as="section" tone="default" className="v2-pf-card" aria-label={tp("profile.help")}>
            <ProfileRow icon="star" tint href={METHOD_HREF} label={t("nav.method")} labelId="pf-method-l" />
            <ProfileRow icon="lock" href={`${METHOD_HREF}#sukromie`} label={tp("profile.privacy")} labelId="pf-privacy-l" />
          </Card>
          <ProfileAccount
            childId={child.id}
            childName={child.first_name}
            canCancel={billing && state === "active"}
            therapist={withTherapist}
            preview={accountPreview}
          />
          <div className="v2-cap v2-pf-foot">
            <p>{tp("profile.disclaimer")}</p>
            <p>{tp("profile.version", { version: pkg.version })}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
