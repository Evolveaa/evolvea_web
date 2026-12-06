import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/ds";
import { CatalogSection, type CatalogItem } from "@/components/home-v2/CatalogSection";
import { ageCookieName } from "@/components/home-v2/ageCookie";
import { HomeTherapistCard, type PlanTile } from "@/components/home-v2/TherapistCard";
import { RecommendedCard, type CardData, type DraftTitle, type HeroArtData } from "@/components/parent/RecommendedCard";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { Card, SectionLabel, V2Icon } from "@/components/v2";
import { childAge, defaultAgeFilter, fitsAge, parseAgeFilter, recommendedNext } from "@/lib/conversation/age";
import { loadConversation } from "@/lib/conversation/content";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { formatKind, minutesOf } from "@/lib/conversation/meta";
import type { ConversationSummary } from "@/lib/conversation/types";
import { getConversationProgress } from "@/lib/data/conversation";
import { getUnreadCountForChild } from "@/lib/data/unread";
import { getActiveChild, getActivePlan, getRecentSessions, planProgress, todayQueue, type PlanEntry } from "@/lib/data/parent";
import { getSessionProfile } from "@/lib/data/user";
import { conversationCatalog, therapistNamesFor } from "@/lib/parent/data";
import { conversationRef, greetingFor } from "@/lib/parent/view";
import { AREA_KEYS, PICTURE_COVERS, type AreaOrDomain } from "@/lib/v2/areas";
import { METHOD_HREF } from "@/lib/v2/routes";
import "@/styles/ds/screens/home-v2.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.exercises")} · Evolvea` };
}

const slugOf = (n: number) => `cv-${String(n).padStart(2, "0")}`;

/** The whole session history (the same window as Pokrok): a plan item done in July is still done. */
const FULL_HISTORY_DAYS = 3650;

/** First word of the parent's name, when there is a real one (never an e-mail address). */
function firstName(full: string | null | undefined): string | null {
  const w = full?.trim().split(/\s+/)[0];
  return w && !w.includes("@") ? w : null;
}

/**
 * Cvičenia (Design v2 SPEC §3, §4; mockup `?f=home`): greeting → hero (resume the local draft, else the next plan
 * item when a therapist is linked, else a recommended conversation) + the "Od logopéda" card ONLY with a linked
 * therapist → "Rozhovory": age chip, area chips, the conversations as covers by area. Billing is paused: no trial,
 * price or checkout is ever shown here.
 */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ age?: string | string[]; preview?: string }> }) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  /* non-production preview of states that need write flows (the same names on every parent screen):
     ?preview=none (shown as a family without a therapist), ?preview=resume (an unfinished conversation) */
  const preview = process.env.NODE_ENV !== "production" ? (await searchParams).preview : undefined;
  const linked = !!child.therapist_id && preview !== "none";
  const [sp, jar, t, tv, tn, tp, format, catalog, progress, session] = await Promise.all([
    searchParams,
    cookies(),
    getTranslations("ev"),
    getTranslations("evV2.home"),
    getTranslations("evV2.nav"),
    getTranslations("evParent"),
    getFormatter(),
    conversationCatalog(),
    getConversationProgress(child.id),
    getSessionProfile(),
  ]);
  const [plan, sessions, therapists, unread] = await Promise.all([
    linked ? getActivePlan(child.id) : Promise.resolve(null),
    getRecentSessions(child.id, FULL_HISTORY_DAYS),
    linked ? therapistNamesFor([child]) : Promise.resolve(new Map<string, string>()),
    session && linked ? getUnreadCountForChild(child.id, session.profile.id) : Promise.resolve(0),
  ]);

  const now = new Date();
  const contentLang = catalog.list[0]?.lang;
  const langAttr = contentLang && contentLang !== catalog.locale ? contentLang : undefined;
  const therapistName = linked && child.therapist_id ? (therapists.get(child.therapist_id) ?? tv("therapistFallback")) : undefined;

  /* ---------------- the conversations' own pictures (cv 6, 9, 13, 15, 18, 19), in the content language */
  const pictures = new Map<string, string[]>();
  if (contentLang) {
    const bundles = await Promise.all(PICTURE_COVERS.map((n) => loadConversation(slugOf(n), contentLang)));
    for (const b of bundles) if (b?.pictures?.length) pictures.set(b.slug, b.pictures.map((p) => p.src));
  }

  /* ---------------- age filter: the chosen age (?age=, else the per-child cookie), else from the birth year */
  const age = childAge(child.birth_year, now);
  const stored = parseAgeFilter(jar.get(ageCookieName(child.id))?.value, defaultAgeFilter(age));
  const filter = parseAgeFilter(sp.age, stored);
  const visible = catalog.list.filter((c) => fitsAge(c, filter));

  const shortFormat = (c: ConversationSummary) => {
    const k = formatKind(c);
    return k ? t(`format.${k}`) : c.format;
  };
  const timeOf = (c: ConversationSummary) => t("common.minutes", { n: minutesOf(c) });
  const metaOf = (c: ConversationSummary) => `${shortFormat(c)}${t("common.separator")}${timeOf(c)}`;
  const artOf = (c: ConversationSummary): HeroArtData => ({ n: c.n, area: c.area, pictures: pictures.get(c.slug) ?? [] });

  const items: CatalogItem[] = visible.map((c) => ({
    slug: c.slug,
    n: c.n,
    area: c.area,
    title: c.title,
    href: `/app/conversation/${c.slug}`,
    format: shortFormat(c),
    time: timeOf(c),
    pictures: pictures.get(c.slug) ?? [],
    lang: langAttr,
  }));

  /* ---------------- therapist plan (only with a linked therapist): every item is done once, DAILY_DOSE a day */
  const planned = planProgress(linked ? plan : null, sessions, now);
  const queue = todayQueue(planned);
  const entryConv = (e: PlanEntry) => {
    const ref = conversationRef(e.item.exercises);
    return ref ? { ref, summary: catalog.bySlug.get(ref.slug) } : null;
  };
  const entryTitle = (e: PlanEntry) => entryConv(e)?.summary?.title ?? e.item.exercises.title;
  const entryArea = (e: PlanEntry): AreaOrDomain => entryConv(e)?.ref.area ?? e.item.exercises.domain;
  /* an unfinished conversation takes the hero (the draft's cookie mirror says so on the server): the next plan item
     then waits among the tiles instead of disappearing from the screen */
  const draftHint = preview === "resume" ? { slug: "cv-15", step: 3 } : parseDraftHint(jar.get(draftHintCookie(child.id))?.value);
  const resumes = !!draftHint && catalog.list.some((c) => c.slug === draftHint.slug);
  const tileEntries =
    resumes && queue.hero ? [queue.hero, ...queue.tiles].sort((a, b) => a.item.sort_order - b.item.sort_order) : queue.tiles;
  const tiles: PlanTile[] = tileEntries.map((e) => {
    const c = entryConv(e)?.summary;
    return {
      id: e.item.id,
      href: `/app/exercise/${e.item.id}`,
      title: entryTitle(e),
      area: entryArea(e),
      // the icon already says the area: the duration only, worded as on the hero and on Celý plán ("asi 5 min")
      meta: c ? timeOf(c) : tp("home.dose.minutes", { n: e.item.exercises.duration_minutes }),
      done: e.doneToday,
      lang: entryConv(e) ? langAttr : undefined,
    };
  });
  const therapistStatus = !linked
    ? undefined
    : !plan || planned.entries.length === 0
      ? tv("therapistNoPlan")
      : planned.allDone
        ? tp("home.dose.allDone")
        : queue.dayDone
          ? tp("home.dose.dayDone")
          : undefined;

  /* ---------------- hero (priority 2-4; the draft, priority 1, is the client's) */
  const firstRun = progress.size === 0 && sessions.length === 0;
  let card: CardData | null = null;
  const hero = linked ? queue.hero : null;
  if (hero) {
    const conv = entryConv(hero);
    card = {
      kind: "start",
      art: conv?.summary ? artOf(conv.summary) : { n: 0, area: entryArea(hero), pictures: [] },
      caption: tv("tagPlan"),
      title: entryTitle(hero),
      meta: conv?.summary ? metaOf(conv.summary) : tp("home.dose.minutes", { n: hero.item.exercises.duration_minutes }),
      action: t("home.recommended.action"),
      href: `/app/exercise/${hero.item.id}`,
      detailHref: conv ? `/app/conversation/${conv.ref.slug}` : undefined,
      lang: conv ? langAttr : undefined,
    };
  } else {
    const rec = recommendedNext(catalog.list, filter, progress);
    if (rec) {
      card = {
        kind: "start",
        art: artOf(rec),
        caption: firstRun ? tv("tagFirst") : tv("tagToday"),
        title: rec.title,
        meta: metaOf(rec),
        action: t("home.recommended.action"),
        href: `/app/play/${rec.slug}`,
        detailHref: `/app/conversation/${rec.slug}`,
        lang: langAttr,
      };
    } else if (visible.length > 0) {
      card = { kind: "info", title: t("home.allDone.title"), body: t("home.allDone.body") };
    }
  }
  /* the recommended conversation is the hero: its card goes to the end of its shelf, so it never shows twice above
     the fold (it stays in the catalogue) */
  const heroSlug = card?.kind === "start" && card.detailHref ? card.detailHref.split("/").pop() : undefined;
  const shelfItems = heroSlug ? [...items.filter((i) => i.slug !== heroSlug), ...items.filter((i) => i.slug === heroSlug)] : items;
  const drafts: Record<string, DraftTitle> = Object.fromEntries(
    catalog.list.map((c) => [c.slug, { title: c.title, questions: c.questionCount, art: artOf(c), minutes: minutesOf(c), lang: langAttr }]),
  );

  const greeting = t(`home.greeting.${greetingFor(now)}`);
  const name = firstName(session?.profile.full_name);
  const today = format.dateTime(now, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Bratislava" });
  const nothingYet = catalog.list.length === 0;
  const hiddenByAge = catalog.list.length - visible.length;

  const therapistCard = therapistName ? (
    <HomeTherapistCard
      name={therapistName}
      tiles={tiles}
      status={therapistStatus}
      unread={unread}
      unreadLabel={unread > 0 ? t("nav.unread", { n: unread }) : undefined}
    />
  ) : null;

  return (
    <div className="v2h">
      <header className="v2h-greet">
        <SectionLabel>{today}</SectionLabel>
        <h1 className="v2-d-l">{name ? tv("greetingName", { greeting, name }) : tv("greeting", { greeting })}</h1>
      </header>

      {nothingYet ? (
        <>
          <EmptyState className="v2h-empty" icon="book-open" title={tv("noCatalog")} />
          {therapistCard}
        </>
      ) : (
        <div className={["v2h-top", therapistCard && "v2h-top--ther"].filter(Boolean).join(" ")}>
          <RecommendedCard card={card} childId={child.id} drafts={drafts} hint={draftHint} pinned={preview === "resume"} alone={!therapistCard} />
          {therapistCard}
        </div>
      )}

      {!nothingYet && (
        <CatalogSection childId={child.id} items={shelfItems} areas={AREA_KEYS} filter={filter} hiddenByAge={hiddenByAge} />
      )}

      {/* the method page, on every width (the desktop rail has no card of its own) */}
      <Card href={`${METHOD_HREF}?from=home`} className="v2h-teaser">
        <span className="v2-card-title">{tn("method")}</span>
        <span className="v2h-teaser__go">
          <V2Icon name="arrowR" />
        </span>
      </Card>
    </div>
  );
}
