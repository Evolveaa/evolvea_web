import "@/styles/ds/screens/profile.css";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import pkg from "@/package.json";
import {
  Avatar,
  Group,
  LanguageSetting,
  Row,
  SectionHeader,
  SettingsRow,
  TextSizePreview,
  ThemeSetting,
} from "@/components/ds";
import { ChildSheet } from "@/components/parent/ChildSheet";
import { AccountRows, ChildRows, DangerRows, TextSizeRow, VoiceConsentRow } from "@/components/parent/ProfileControls";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { BILLING_ENABLED, accessState, trialDaysLeft } from "@/lib/billing";
import { childAge } from "@/lib/conversation/age";
import { loadConversationAbout } from "@/lib/conversation/content";
import { getActiveChild, getActivePlan, getSubscription } from "@/lib/data/parent";
import { getUnreadCount } from "@/lib/data/unread";
import { getSessionProfile } from "@/lib/data/user";
import { kidOptions, monthlyPrice, therapistNamesFor } from "@/lib/parent/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.profile");
  return { title: `${t("title")} · Evolvea` };
}

/**
 * Profil (REDESIGN §1.7, DESIGN-WEB §3.4, mockups e, f): child, therapist,
 * subscription, voice recordings, settings (language, theme, text size), about,
 * account. Settings rows open sheets; destructive actions ask first.
 */
export default async function ProfilePage() {
  const session = await getSessionProfile();
  const { child, children } = await getActiveChild();
  if (!child || !session) return <RedeemScreen />;

  const [t, tp, format, sub, plan, therapists, unread, price, about] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evParent"),
    getFormatter(),
    getSubscription(child.id),
    getActivePlan(child.id),
    therapistNamesFor([child]),
    getUnreadCount(session.profile.id),
    monthlyPrice(),
    getLocale().then(loadConversationAbout),
  ]);
  const kids = children.length > 1 ? await kidOptions(children) : [];
  const now = new Date();
  const age = childAge(child.birth_year, now);
  const state = accessState(sub, now);
  const therapist = child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  const year = Number(now.toLocaleDateString("en-US", { timeZone: "Europe/Bratislava", year: "numeric" }));
  // ages 3–15 (the child form's range), newest first; the stored year is always offered
  const years = Array.from({ length: 13 }, (_, i) => year - 3 - i).filter((y) => y >= 2005 && y <= 2030);
  if (child.birth_year !== null && !years.includes(child.birth_year)) years.push(child.birth_year);
  const stateLabel =
    state === "trial" && sub ? tp("profile.state.trial", { n: trialDaysLeft(sub, now) }) : tp(`profile.state.${state}`);

  return (
    <div className="profile pa-screen-end">
      <header className="profile-head">
        <Avatar name={child.first_name} size={56} />
        <div className="profile-head__text">
          <h1 className="t-large">{child.first_name}</h1>
          {age !== null && <p className="t-foot t-soft">{tp("child.age", { n: age })}</p>}
        </div>
        {kids.length > 1 && <ChildSheet kids={kids} activeId={child.id} variant="switch" />}
      </header>

      <SectionHeader id="profile-child" title={tp("profile.child")} />
      <Group list labelledBy="profile-child">
        <ChildRows
          child={{ id: child.id, name: child.first_name, avatar: child.avatar, birthYear: child.birth_year }}
          years={years.sort((a, b) => b - a)}
        />
      </Group>

      {therapist && (
        <>
          <SectionHeader id="profile-therapist" title={tp("profile.therapist")} />
          <Group list labelledBy="profile-therapist">
            <Row
              avatar={<Avatar name={therapist} />}
              title={therapist}
              meta={
                plan
                  ? tp("profile.therapistPlan", {
                      title: plan.title,
                      date: format.dateTime(new Date(plan.created_at), { day: "numeric", month: "numeric" }),
                    })
                  : tp("profile.therapistNoPlan")
              }
              trailing="none"
            />
            <SettingsRow
              label={tp("profile.writeMessage")}
              href="/app/messages"
              dot={unread > 0}
              value={unread > 0 ? tp("profile.unread", { n: unread }) : undefined}
            />
          </Group>
        </>
      )}

      {BILLING_ENABLED && (
        <>
          <SectionHeader id="profile-sub" title={tp("profile.subscription")} />
          <Group list labelledBy="profile-sub">
            <SettingsRow label={tp("profile.planName")} value={stateLabel} href="/app/checkout" />
            {state !== "active" && (
              <SettingsRow action label={tp("profile.activate")} value={tp("pricePerMonth", { value: price })} href="/app/checkout" />
            )}
          </Group>
        </>
      )}

      <SectionHeader id="profile-voice" title={tp("profile.voice")} />
      <Group list labelledBy="profile-voice">
        <VoiceConsentRow childId={child.id} initial={!!child.speech_consent_at} />
      </Group>
      <p className="t-foot t-soft profile-hint">{tp("profile.voiceHint")}</p>

      <SectionHeader id="profile-settings" title={tp("profile.settings")} />
      <Group list labelledBy="profile-settings">
        <LanguageSetting />
        <ThemeSetting />
        <TextSizeRow />
      </Group>
      <TextSizePreview className="profile-preview" />

      <SectionHeader id="profile-app" title={tp("profile.app")} />
      <Group list labelledBy="profile-app">
        <SettingsRow label={tp("profile.aboutMethod")} href="/app/profile/about" />
        <SettingsRow label={tp("profile.privacy")} href="/app/profile/about#sukromie" />
      </Group>

      <SectionHeader id="profile-account" title={tp("profile.account")} />
      <Group list labelledBy="profile-account">
        {session.user.email && <SettingsRow label={tp("profile.email")} value={session.user.email} />}
        <AccountRows />
      </Group>
      <Group list className="profile-danger" label={tp("profile.account")}>
        <DangerRows childId={child.id} childName={child.first_name} canCancel={BILLING_ENABLED && state === "active"} />
      </Group>

      <p className="t-foot t-soft profile-foot">
        {about.disclaimer} {tp("profile.version", { version: pkg.version })}
      </p>
    </div>
  );
}
