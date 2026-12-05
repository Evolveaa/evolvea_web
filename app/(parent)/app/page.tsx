import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar, EmptyState, Group, Note, Row, SectionHeader, SettingsRow } from "@/components/ds";
import { AgeFilter } from "@/components/parent/AgeFilter";
import { ChildSheet } from "@/components/parent/ChildSheet";
import { ConversationAreas, type AreaGroup } from "@/components/parent/ConversationAreas";
import { RecommendedCard, type CardData, type DraftTitle } from "@/components/parent/RecommendedCard";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { SubscriptionNote } from "@/components/parent/SubscriptionNote";
import { BILLING_ENABLED, accessState, canPractise, trialDaysLeft } from "@/lib/billing";
import { childAge, defaultAgeFilter, fitsAge, parseAgeFilter, recommendedNext } from "@/lib/conversation/age";
import { formatKind, materialsOf, minutesOf } from "@/lib/conversation/meta";
import { AREAS, type ConversationSummary } from "@/lib/conversation/types";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { getConversationProgress } from "@/lib/data/conversation";
import { getUnreadCount } from "@/lib/data/unread";
import { getSessionProfile } from "@/lib/data/user";
import {
  buildWeekOverview,
  getActiveChild,
  getActivePlan,
  getRecentSessions,
  getSubscription,
  type TodayEntry,
} from "@/lib/data/parent";
import { conversationCatalog, kidOptions, monthlyPrice, therapistNamesFor } from "@/lib/parent/data";
import { conversationRef, doseEntries, greetingFor, trialEndsToday } from "@/lib/parent/view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.exercises")} · Evolvea` };
}

/**
 * Cvičenia (REDESIGN §1.2, DESIGN-WEB §3.1 / §5.1, mockups a, b, t): greeting +
 * title (+ child pill) → trial note → recommended card → "Od logopéda dnes" →
 * "Rozhovory" with the age pill → five area sections. At ≥ 1280 the trial
 * note, the week and the therapist move into a context column.
 */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ age?: string | string[] }> }) {
  const { child, children } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const [sp, t, tp, td, format, plan, sessions, sub, catalog, progress, session, price] = await Promise.all([
    searchParams,
    getTranslations("ev"),
    getTranslations("evParent"),
    getTranslations("domains"),
    getFormatter(),
    getActivePlan(child.id),
    getRecentSessions(child.id),
    getSubscription(child.id),
    conversationCatalog(),
    getConversationProgress(child.id),
    getSessionProfile(),
    monthlyPrice(),
  ]);
  const [kids, therapists, unread] = await Promise.all([
    children.length > 1 ? kidOptions(children) : Promise.resolve([]),
    therapistNamesFor([child]),
    session ? getUnreadCount(session.profile.id) : Promise.resolve(0),
  ]);

  const now = new Date();
  const state = accessState(sub, now);
  const locked = !canPractise(sub, now);
  const week = buildWeekOverview(plan, sessions, now);
  const dose = doseEntries(week);
  const doneToday = dose.filter((e) => e.doneToday).length;
  /* the card, the header count and the list all read this one ordered array */
  const nextEntry = dose.find((e) => !e.doneToday);
  const weekDone = week.targetTotal > 0 && week.doneTotal >= week.targetTotal;
  const contentLang = catalog.list[0]?.lang;
  const langAttr = contentLang && contentLang !== catalog.locale ? contentLang : undefined;
  const sep = t("common.separator");
  /* a "·" never starts or ends a wrapped line: it is glued to both neighbours */
  const joinMeta = (parts: string[]) => parts.join(`\u00a0${sep.trim()}\u00a0`);
  const therapistName = child.therapist_id ? therapists.get(child.therapist_id) : undefined;
  const checkoutHref = "/app/checkout?from=home";

  /* ---------------- conversations: age filter, done states */
  const age = childAge(child.birth_year, now);
  const filter = parseAgeFilter(sp.age, defaultAgeFilter(age));
  const visible = catalog.list.filter((c) => fitsAge(c, filter));
  const shortFormat = (c: ConversationSummary) => {
    const k = formatKind(c);
    return k ? t(`format.${k}`) : c.format;
  };
  const conversationMeta = (c: ConversationSummary) => [
    shortFormat(c),
    t("exercise.ages", { min: c.ageMin, max: c.ageMax }),
    t("common.minutes", { n: minutesOf(c) }),
  ];
  const groups: AreaGroup[] = AREAS.map((area) => {
    const items = visible
      .filter((c) => c.area === area)
      .map((c) => {
        const p = progress.get(c.slug);
        return {
          slug: c.slug,
          n: c.n,
          title: c.title,
          href: `/app/conversation/${c.slug}`,
          parts: conversationMeta(c),
          format: shortFormat(c),
          doneLabel: p ? t("exercise.doneOn", { date: format.dateTime(new Date(p.lastAt), { day: "numeric", month: "numeric" }) }) : undefined,
          lang: langAttr,
        };
      });
    return { area, title: t(`area.${area}.name`), done: items.filter((i) => i.doneLabel).length, items };
  }).filter((g) => g.items.length > 0);

  /* ---------------- plan items: titles and meta */
  const entryTitle = (e: TodayEntry) => {
    const conv = conversationRef(e.item.exercises);
    return (conv && catalog.bySlug.get(conv.slug)?.title) || e.item.exercises.title;
  };
  const entryMeta = (e: TodayEntry, withSupport: boolean): string[] => {
    const conv = conversationRef(e.item.exercises);
    const c = conv ? catalog.bySlug.get(conv.slug) : undefined;
    if (conv) {
      const head = [tp("home.dose.conversation"), t(`area.${conv.area}.name`)];
      return e.doneToday ? [...head, tp("home.dose.doneToday")] : [...head, c ? t("common.minutes", { n: minutesOf(c) }) : tp("home.dose.minutes", { n: e.item.exercises.duration_minutes })];
    }
    const domain = td(e.item.exercises.domain);
    if (e.doneToday) return [domain, tp("home.dose.doneToday")];
    const parts = [domain, tp("home.dose.minutes", { n: e.item.exercises.duration_minutes })];
    if (withSupport) parts.push(tp(`home.support.${Math.min(3, Math.max(1, e.item.support_level))}` as "home.support.1"));
    return parts;
  };
  const entryHref = (e: TodayEntry) => (locked ? checkoutHref : `/app/exercise/${e.item.id}`);

  /* ---------------- recommended card (priority 2–4; the draft is the client's) */
  const firstRun = progress.size === 0 && sessions.length === 0;
  let card: CardData | null = null;
  if (locked) {
    card = {
      kind: "start",
      overline: tp(`home.card.locked.${state === "canceled" ? "canceled" : state === "none" ? "none" : "expired"}`),
      title: tp("home.card.locked.title"),
      meta: [tp("home.card.locked.body", { value: price })],
      action: tp("home.card.locked.action"),
      href: checkoutHref,
    };
  } else if (nextEntry) {
    const next = nextEntry;
    const conv = conversationRef(next.item.exercises);
    card = {
      kind: "start",
      overline: tp("home.card.fromPlan"),
      title: entryTitle(next),
      meta: [joinMeta(entryMeta(next, true))],
      action: tp("home.card.start"),
      href: `/app/exercise/${next.item.id}`,
      detailHref: conv ? `/app/conversation/${conv.slug}` : undefined,
      lang: conv ? langAttr : undefined,
    };
  } else {
    const rec = recommendedNext(catalog.list, filter, progress);
    if (rec) {
      const materials = materialsOf(rec);
      card = {
        kind: "start",
        overline: firstRun ? t("home.recommended.first") : t("home.recommended.label"),
        title: rec.title,
        meta: [joinMeta(conversationMeta(rec)), ...(materials ? [t("home.recommended.materials", { materials })] : [])],
        action: t("home.recommended.action"),
        href: `/app/play/${rec.slug}`,
        detailHref: `/app/conversation/${rec.slug}`,
        lang: langAttr,
      };
    } else if (visible.length > 0) {
      card = { kind: "info", title: t("home.allDone.title"), body: t("home.allDone.body") };
    }
  }
  const draftHint = parseDraftHint((await cookies()).get(draftHintCookie(child.id))?.value);
  const drafts: Record<string, DraftTitle> = Object.fromEntries(
    catalog.list.map((c) => [c.slug, { title: c.title, questions: c.questionCount, lang: langAttr }]),
  );

  /* ---------------- trial note */
  const subNote =
    BILLING_ENABLED && state === "trial" && sub ? (
      <SubscriptionNote
        title={tp("home.sub.title")}
        line={trialEndsToday(sub, now) ? tp("home.sub.lastDay", { value: price }) : tp("home.sub.daysLeft", { n: trialDaysLeft(sub, now), value: price })}
        action={tp("home.sub.action")}
      />
    ) : null;

  const greeting = t(`home.greeting.${greetingFor(now)}`);
  const weekCount = tp("home.dose.weekCount", { n: week.doneTotal, total: week.targetTotal });
  const showDose = !!plan && week.all.length > 0;
  /* production state today: no plan and no conversation rows yet -> nothing to show, say so */
  const nothingYet = !card && !showDose && catalog.list.length === 0;

  return (
    <div className="home">
      <header className="home-head">
        <div className="home-head__text">
          <p className="t-foot t-soft">{greeting}</p>
          <h1 className="t-large">{t("tabs.exercises")}</h1>
        </div>
        {kids.length > 1 && <ChildSheet kids={kids} activeId={child.id} variant="pill" />}
      </header>

      <div className="home-aside">
        {subNote}
        {showDose && (
          <section className="home-aside__desk" aria-labelledby="home-week">
            <SectionHeader id="home-week" title={tp("plan.week")} done={week.doneTotal} total={week.targetTotal} />
            <Group list>
              {plan?.note && (
                <li className="home-aside__note">
                  <p className="t-over t-soft">{tp("plan.note")}</p>
                  <p className="t-callout">{plan.note}</p>
                </li>
              )}
              <SettingsRow link label={tp("home.dose.wholePlan")} href="/app/plan" />
            </Group>
          </section>
        )}
        {therapistName && (
          <section className="home-aside__desk" aria-labelledby="home-therapist">
            <SectionHeader id="home-therapist" title={tp("home.therapist.title")} />
            <Group list>
              <Row avatar={<Avatar name={therapistName} />} title={therapistName} meta={tp("home.therapist.meta")} trailing="none" />
              <SettingsRow
                link
                label={tp("profile.writeMessage")}
                href="/app/messages"
                dot={unread > 0}
                value={unread > 0 ? tp("profile.unread", { n: unread }) : undefined}
              />
            </Group>
          </section>
        )}
      </div>

      {nothingYet && (
        <EmptyState
          className="home-empty"
          icon="book-open"
          title={tp("plan.empty.title")}
          body={therapistName ? tp("plan.empty.bodyNoConversations") : tp("plan.empty.bodyBare")}
          action={therapistName ? { label: tp("profile.writeMessage"), href: "/app/messages" } : undefined}
        />
      )}
      {nothingYet && therapistName && (
        <section className="home-empty-therapist" aria-labelledby="home-empty-therapist">
          <SectionHeader id="home-empty-therapist" title={tp("home.therapist.title")} />
          <Group list labelledBy="home-empty-therapist">
            <Row avatar={<Avatar name={therapistName} />} title={therapistName} meta={tp("home.therapist.meta")} trailing="none" />
          </Group>
        </section>
      )}

      <RecommendedCard card={card} childId={child.id} drafts={drafts} locked={locked} hint={draftHint} />

      {showDose && (
        <section className="home-dose" aria-labelledby="home-dose">
          {weekDone ? (
            <>
              <SectionHeader id="home-dose" title={tp("home.dose.titleWeek")} aside={<span className="t-foot t-soft ds-num">{weekCount}</span>} />
              <Note>
                {tp("home.dose.weekDone")}
                <Link href="/app/plan" className="link pa-note-link">
                  {tp("home.dose.wholePlan")}
                </Link>
              </Note>
            </>
          ) : (
            <>
              <SectionHeader id="home-dose" title={tp("home.dose.title")} done={doneToday} total={dose.length} />
              <Group list labelledBy="home-dose">
                {dose.map((e) => {
                  const conv = conversationRef(e.item.exercises);
                  return (
                    <Row
                      key={e.item.id}
                      href={entryHref(e)}
                      title={<span lang={conv ? langAttr : undefined}>{entryTitle(e)}</span>}
                      meta={joinMeta(entryMeta(e, false))}
                      wrap
                      trailing={e.doneToday ? "check" : "chevron"}
                      trailingLabel={e.doneToday ? t("exercise.done") : undefined}
                    />
                  );
                })}
                <SettingsRow link label={tp("home.dose.wholePlan")} value={weekCount} href="/app/plan" className="home-dose__all" />
              </Group>
            </>
          )}
        </section>
      )}

      {/* conversations appear once their DB rows exist (supabase/seed/conversation.sql) */}
      {catalog.list.length > 0 && (
        <section className="home-convs" aria-labelledby="home-convs">
          <div className="home-convs__head">
            <h2 id="home-convs" className="t-title">
              {tp("home.conversations.title")}
            </h2>
            <AgeFilter value={filter} />
          </div>
          <p className="t-foot t-soft home-convs__lead">{tp("home.conversations.lead")}</p>
          {groups.length === 0 ? (
            <EmptyState icon="book-open" title={t("home.empty")} action={{ label: t("home.filter.all"), href: "/app?age=all" }} />
          ) : (
            <ConversationAreas groups={groups} childId={child.id} />
          )}
        </section>
      )}
    </div>
  );
}
