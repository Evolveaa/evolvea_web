import "@/styles/ds/screens/progress-v2.css";
import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { useTranslations } from "next-intl";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button, Group, Row } from "@/components/ds";
import ConversationSessionDetail from "@/components/parent/ConversationSessionDetail";
import { ProgressDraftCard, type DraftTitle } from "@/components/parent/ProgressDraftRow";
import { FIXTURE_DRAFT, fixtureGoals, fixtureSessions, previewOf } from "@/components/parent/ProgressPreview";
import { ProgressSheetRow } from "@/components/parent/ProgressSheetRow";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import {
  AREAS_V2,
  AreaMark,
  Card,
  CardHeader,
  Cover,
  DisplayTitle,
  SectionLabel,
  TierTally,
  V2Icon,
  areaFamily,
  useAreaName,
  type AreaKey,
} from "@/components/v2";
import { childAge, defaultAgeFilter, recommendedNext } from "@/lib/conversation/age";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { formatKind, minutesOf } from "@/lib/conversation/meta";
import { loadConversation } from "@/lib/conversation/content";
import { parseConversationDetail, savedQuote } from "@/lib/conversation/session";
import type { ContentLang } from "@/lib/conversation/types";
import { getGoals } from "@/lib/data/clinical";
import { getActiveChild, getActivePlan, getExercisesByIds, getRecentSessions, localDayKey, type SessionRow } from "@/lib/data/parent";
import { conversationCatalog } from "@/lib/parent/data";
import { THERAPIST_ENABLED } from "@/lib/therapist";
import { HISTORY_PAGE, appDayKey, conversationRef, historyPages, sessionMinutes, visibleGoals } from "@/lib/parent/view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.progress")} · Evolvea` };
}

/** Rows of the "Naposledy" card before "Všetky". */
const RECENT = 6;

const DAY_MS = 86_400_000;
const daysBetween = (laterKey: string, earlierKey: string) =>
  Math.round((Date.parse(`${laterKey}T12:00:00Z`) - Date.parse(`${earlierKey}T12:00:00Z`)) / DAY_MS);

/** The two words a legacy (therapist plan) exercise keeps for the parent: the child's plan and self-evaluation. */
type SelfEval = "great" | "ok" | "hard";
const SELF_EVALS: readonly string[] = ["great", "ok", "hard"];
function metacognitionOf(detail: SessionRow["detail"]): {
  strategy: string | null;
  selfEval: SelfEval | null;
} {
  const m = detail && typeof detail === "object" && !Array.isArray(detail) ? detail.metacognition : undefined;
  if (!m || typeof m !== "object" || Array.isArray(m)) return { strategy: null, selfEval: null };
  const strategy = typeof m.strategy === "string" && m.strategy.trim() ? m.strategy.trim() : null;
  const selfEval = typeof m.selfEval === "string" && SELF_EVALS.includes(m.selfEval) ? (m.selfEval as SelfEval) : null;
  return { strategy, selfEval };
}

/**
 * Pokrok (design v2 SPEC §4): a headline that counts what the family really did (conversations and/or exercises from
 * the therapist's plan), ONE neutral card for the unfinished conversation ("Rozpracované: … · otázka 2 z 6" +
 * "Pokračovať"), what is finished by area (icon + the titles of finished conversations, or "Zatiaľ nič"; never a
 * placeholder per catalogue item), "Naposledy" (finished conversations only) and the privacy line. No streaks,
 * scores, ratios, per-answer tallies or percentages (§0), no orb. With a connected speech therapist one card lists
 * the goals ("Na čom pracujeme"). Empty = the headline "Prvý rozhovor vás čaká." and the recommended conversation.
 * `?open=<slug>` opens the latest record of that conversation (the detail's and the done screen's "Pozrieť odpovede").
 */
export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{
    history?: string | string[];
    preview?: string | string[];
    open?: string | string[];
  }>;
}) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const sp = await searchParams;
  const preview = previewOf(sp.preview);
  const openSlug = typeof sp.open === "string" ? sp.open : undefined;
  const [t, tv, tp, td, tl, tpl, format, catalog, realSessions] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evV2.progress"),
    getTranslations("evParent"),
    getTranslations("evV2.domains"),
    getTranslations("evLegacy.done"),
    getTranslations("player.selfEval"),
    getFormatter(),
    conversationCatalog(),
    getRecentSessions(child.id, 3650),
  ]);
  const now = new Date();
  const hasTherapist =
    THERAPIST_ENABLED && (preview === "filled" || preview === "none" ? false : preview === "therapist" ? true : !!child.therapist_id);
  const sep = t("common.separator");
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;

  const fixture = preview === "filled" || preview === "therapist";
  const sessions: SessionRow[] =
    preview === "empty" ? [] : fixture ? fixtureSessions(child.id, (slug) => catalog.bySlug.get(slug)?.title ?? slug, now) : realSessions;
  const exercises =
    fixture || sessions.length === 0 ? new Map() : await getExercisesByIds([...new Set(sessions.map((s) => s.exercise_id))]);

  /* the unfinished conversation (cookie mirror of the local draft; the client re-checks it) */
  const cookieHint = parseDraftHint((await cookies()).get(draftHintCookie(child.id))?.value);
  const hint = fixture || preview === "draft" ? FIXTURE_DRAFT : cookieHint;
  const forceHint = fixture || preview === "draft";
  const drafts: Record<string, DraftTitle> = Object.fromEntries(
    [...catalog.bySlug.values()].map((c) => [c.slug, { title: c.title, questions: c.questionCount, lang: langAttr }]),
  );

  /* ---------------- per session: conversation or legacy exercise */
  interface Rec {
    s: SessionRow;
    conv: ReturnType<typeof parseConversationDetail>;
    ref: { slug: string; area: AreaKey } | null;
    area: AreaKey;
  }
  // B2C: only the conversations count; a therapist's plan (legacy) exercises stay in the database but are not listed
  const recs: Rec[] = sessions
    .map((s) => {
      const ex = exercises.get(s.exercise_id);
      const conv = parseConversationDetail(s.detail);
      const ref = conv ? { slug: conv.slug, area: conv.area } : conversationRef(ex);
      return {
        s,
        conv,
        ref,
        area: ref ? ref.area : ex ? areaFamily(ex.domain) : "stories",
      };
    })
    .filter((r) => THERAPIST_ENABLED || r.ref !== null);
  const doneSlugs = new Set(recs.flatMap((r) => (r.ref ? [r.ref.slug] : [])));
  const convCount = doneSlugs.size;
  /* distinct exercises from the therapist's plan (records that are not one of the 20 conversations) */
  const exCount = new Set(recs.flatMap((r) => (r.ref ? [] : [r.s.exercise_id]))).size;

  const privacy = (
    <p className="v2-cap v2-note-line">
      <V2Icon name="lock" size="xs" />
      {hasTherapist ? tv("privacyTherapist") : tv("privacyOwn")}
    </p>
  );

  /* ================================================================ EMPTY */
  if (recs.length === 0) {
    const rec = recommendedNext(catalog.list, defaultAgeFilter(childAge(child.birth_year, now)), doneSlugs);
    const recMeta = rec
      ? [
          (() => {
            const k = formatKind(rec);
            return k ? t(`format.${k}`) : rec.format;
          })(),
          t("common.minutes", { n: minutesOf(rec) }),
        ].join(sep)
      : null;
    return (
      <div className="v2-pg v2-pg-empty">
        <div className="v2-pg-empty__txt">
          <SectionLabel>{tv("kicker", { name: child.first_name })}</SectionLabel>
          <DisplayTitle size="l" as="h1">
            {tv("empty.title")}
          </DisplayTitle>
        </div>
        <ProgressDraftCard childId={child.id} hint={hint} drafts={drafts} forceHint={forceHint} />
        {rec && (
          <Card href={`/app/conversation/${rec.slug}`} area={rec.area} className="v2-pg-start" aria-label={rec.title}>
            <Cover n={rec.n} area={rec.area} square />
            <span className="v2-pg-start__b">
              <span className="v2-cap">{tv("empty.kicker")}</span>
              <b className="v2-title" lang={langAttr}>
                {rec.title}
              </b>
              <span className="v2-cap">{recMeta}</span>
            </span>
          </Card>
        )}
        {rec && (
          <Button href={`/app/play/${rec.slug}`} block className="v2-pg-empty__btn">
            {tv("empty.action")}
          </Button>
        )}
      </div>
    );
  }

  /* ================================================================ FILLED */
  const convWords = () => (convCount <= 20 ? tv(`words.${convCount}`) : tv("convCount", { n: convCount }));
  const title =
    convCount > 0 && exCount > 0
      ? tv("title.mixed", {
          words: tv("convCount", { n: convCount }),
          n: exCount,
        }) // digits for both, as on Profil
      : convCount > 0
        ? convCount <= 20
          ? tv("title.words", { words: convWords() })
          : tv("title.many", { n: convCount })
        : tv("title.exercises", { n: exCount });

  const todayKey = localDayKey(now);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(catalog.locale) + s.slice(1);

  /* ---------------- history */
  const pages = sp.history === undefined ? 0 : historyPages(sp.history);
  const openAt = openSlug ? recs.findIndex((r) => r.ref?.slug === openSlug) : -1;
  const limit = Math.max(pages === 0 ? RECENT : pages * HISTORY_PAGE, openAt + 1);
  const shown = recs.slice(0, limit);
  const openId = openAt >= 0 ? recs[openAt].s.id : undefined;
  /* the saved answers' quotes: the picked example, else the first example of the level (older records) */
  const bundles = new Map(
    await Promise.all(
      [...new Set(shown.flatMap((r) => (r.conv ? [`${r.conv.slug}|${r.conv.lang}`] : [])))].map(
        async (k) => [k, await loadConversation(k.split("|")[0], k.split("|")[1] as ContentLang)] as const,
      ),
    ),
  );
  const quotesOf = (conv: NonNullable<Rec["conv"]>): (string | null)[] => {
    const ex = bundles.get(`${conv.slug}|${conv.lang}`);
    return conv.answers.map((a) => savedQuote(ex?.questions[a.i], a));
  };
  // finished conversations by the conversation's own area (a conversation added later lands in its area automatically)
  const areaGroups = AREAS_V2.map((a) => ({
    key: a.key,
    items: catalog.list.filter((c) => c.area === a.key && doneSlugs.has(c.slug)).map((c) => ({ slug: c.slug, title: c.title })),
  }));
  const hasMore = recs.length > shown.length;
  const dayLabel = (iso: string) => {
    const diff = daysBetween(todayKey, appDayKey(iso));
    if (diff <= 0) return tv("day.today");
    if (diff === 1) return tv("day.yesterday");
    if (diff < 7)
      return cap(
        format.dateTime(new Date(iso), {
          weekday: "long",
          timeZone: "Europe/Bratislava",
        }),
      );
    if (diff < 14) return tv("day.lastWeek");
    return format.dateTime(new Date(iso), {
      day: "numeric",
      month: "long",
      timeZone: "Europe/Bratislava",
    });
  };

  /* ---------------- therapist: plan (for "Zopakovať cvičenie") and goals (only with a connected therapist) */
  const [plan, goals] = !hasTherapist
    ? [null, []]
    : preview === "therapist"
      ? [await getActivePlan(child.id), fixtureGoals(child.id, now)]
      : await Promise.all([getActivePlan(child.id), getGoals(child.id)]);
  const planItemByExercise = new Map((plan?.plan_items ?? []).map((pi) => [pi.exercise_id, pi.id]));
  const shownGoals = hasTherapist ? visibleGoals(goals, now) : [];

  const recordRow = (r: Rec) => {
    const { s, conv, ref } = r;
    const ex = exercises.get(s.exercise_id);
    const rowTitle = (ref && catalog.bySlug.get(ref.slug)?.title) || ex?.title || "—";
    const lang = ref ? langAttr : undefined;
    const min = sessionMinutes(s);
    const planItem = ref ? undefined : planItemByExercise.get(s.exercise_id);
    const repeat = ref
      ? {
          href: `/app/conversation/${ref.slug}?from=progress`,
          label: tv("sheet.repeat"),
        }
      : planItem
        ? {
            href: `/app/exercise/${planItem}?from=progress`,
            label: tv("sheet.repeatExercise"),
          }
        : null;
    const mc = conv ? null : metacognitionOf(s.detail);
    return (
      <ProgressSheetRow
        key={s.id}
        area={ref ? ref.area : (ex?.domain ?? r.area)}
        title={rowTitle}
        meta={[dayLabel(s.started_at), t("common.minutes", { n: min })].join(sep)}
        sheetTitle={rowTitle}
        label={tv("sheet.open", { title: rowTitle })}
        lang={lang}
        sessionId={s.id}
        therapist={hasTherapist}
        preview={!!preview}
        defaultOpen={s.id === openId}
      >
        <p className="v2-cap">
          {tv("sheet.when", {
            date: format.dateTime(new Date(s.started_at), {
              weekday: "long",
              day: "numeric",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Europe/Bratislava",
            }),
            min,
          })}
        </p>
        {s.parent_note && (
          <section className="v2-pg-note">
            <h3 className="v2-label">{tv("sheet.note")}</h3>
            <p className="v2-body">„{s.parent_note}“</p>
          </section>
        )}
        {conv && (
          <TierTally
            answers={conv.answers.map((a) => a.tier)}
            label={t("summary.tiers", { strong: conv.counts.strong, partial: conv.counts.partial, needs: conv.counts.needs })}
          />
        )}
        {conv && (
          <section>
            <h3 className="v2-label">{tv("sheet.answers")}</h3>
            <ConversationSessionDetail detail={conv} quotes={quotesOf(conv)} />
          </section>
        )}
        {mc && (mc.strategy || mc.selfEval) && (
          <dl className="v2-pg-kv">
            {mc.strategy && (
              <div className="v2-pg-kv__row">
                <dt>{tl("kvPlan")}</dt>
                <dd>{mc.strategy}</dd>
              </div>
            )}
            {mc.selfEval && (
              <div className="v2-pg-kv__row">
                <dt>{tl("kvSelf")}</dt>
                <dd>{tpl(mc.selfEval)}</dd>
              </div>
            )}
          </dl>
        )}
        {repeat && (
          <Button variant="secondary" href={repeat.href}>
            {repeat.label}
          </Button>
        )}
      </ProgressSheetRow>
    );
  };

  return (
    <div className="v2-pg">
      <header className="v2-pg-head">
        <SectionLabel>{tv("kicker", { name: child.first_name })}</SectionLabel>
        <DisplayTitle size="l" as="h1">
          {title}
        </DisplayTitle>
      </header>

      <ProgressDraftCard childId={child.id} hint={hint} drafts={drafts} forceHint={forceHint} />

      <div className="v2-pg-grid">
        <div className="v2-pg-col">
          <Card as="section" pad aria-labelledby="pg-done" className="v2-pg-donecard">
            <CardHeader>
              <h2 id="pg-done" className="v2-title">
                {tv("doneTitle")}
              </h2>
            </CardHeader>
            <ul className="v2-pg-areas">
              {areaGroups
                .filter((g) => g.items.length > 0)
                .map((g) => (
                  <DoneArea key={g.key} area={g.key} items={g.items} lang={langAttr} />
                ))}
            </ul>
            {areaGroups.some((g) => g.items.length === 0) && (
              <NoneAreas areas={areaGroups.filter((g) => g.items.length === 0).map((g) => g.key)} empty={tv("nothingYet")} locale={catalog.locale} />
            )}
          </Card>
        </div>

        {shownGoals.length > 0 && (
          <div className="v2-pg-col">
            <Card as="section" pad aria-labelledby="pg-therapist" className="v2-pg-therapist">
              <CardHeader>
                <h2 id="pg-therapist" className="v2-title">
                  {tv("therapist.goalsTitle")}
                </h2>
                {plan && (
                  <Link href="/app/plan" className="v2-link">
                    {tv("therapist.plan")}
                    <V2Icon name="chevR" />
                  </Link>
                )}
              </CardHeader>
              <div className="v2-pg-list">
                {shownGoals.map((g) => {
                  const meta = [td(g.domain), g.status === "achieved" ? tp("progress.goalDoneLabel") : null].filter(Boolean).join(sep);
                  const feeds = (plan?.plan_items ?? []).filter((pi) => pi.exercises.domain === g.domain);
                  return (
                    <ProgressSheetRow key={g.id} area={g.domain} title={g.title} meta={meta} sheetTitle={g.title} label={g.title}>
                      <p className="v2-cap">{td(g.domain)}</p>
                      <h3 className="v2-label">{tp("progress.goalSheet.feeds")}</h3>
                      {feeds.length > 0 ? (
                        <Group list>
                          {feeds.map((pi) => {
                            const ref = conversationRef(pi.exercises);
                            return (
                              <Row
                                key={pi.id}
                                href={`/app/exercise/${pi.id}?from=progress`}
                                title={
                                  <span lang={ref ? langAttr : undefined}>
                                    {(ref && catalog.bySlug.get(ref.slug)?.title) || pi.exercises.title}
                                  </span>
                                }
                                wrap
                              />
                            );
                          })}
                        </Group>
                      ) : (
                        <p className="v2-cap">{tp("progress.goalSheet.noItems")}</p>
                      )}
                      <Button variant="secondary" href="/app/profile/messages">
                        {tp("progress.goalSheet.write")}
                      </Button>
                    </ProgressSheetRow>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        <Card as="section" pad aria-labelledby="pg-recent" className="v2-pg-hist">
          <CardHeader>
            <h2 id="pg-recent" className="v2-title">
              {tv("recentTitle")}
            </h2>
            {pages === 0 && recs.length > RECENT && (
              <Link href="/app/progress?history=1" scroll={false} className="v2-link">
                {tv("all")}
                <V2Icon name="chevR" />
              </Link>
            )}
          </CardHeader>
          <div className="v2-pg-list v2-pg-list--hist">
            {shown.map(recordRow)}
          </div>
          {hasMore && pages > 0 && (
            <Link href={`/app/progress?history=${pages + 1}`} scroll={false} className="v2-link v2-pg-more">
              {tv("older")}
            </Link>
          )}
        </Card>
      </div>

      {privacy}
    </div>
  );
}

/** Areas with nothing finished yet, in one muted line: "Pocity · Hlásky a slová: zatiaľ nič". */
function NoneAreas({ areas, empty, locale }: { areas: AreaKey[]; empty: string; locale: string }) {
  const ta = useTranslations("evV2");
  const names = areas.map((a) => ta(`areas.${a}`));
  return (
    <p className="v2-cap v2-pg-areas__none">
      {names.join(" · ")}: {empty.toLocaleLowerCase(locale)}
    </p>
  );
}

/** One area of "Hotové rozhovory": its icon and name, then the titles of the finished conversations. */
function DoneArea({ area, items, lang }: { area: AreaKey; items: { slug: string; title: string }[]; lang?: string }) {
  const name = useAreaName(area);
  return (
    <li className={`v2-pg-area a-${area}`}>
      <span className="v2-pg-area__head">
        <AreaMark area={area} size="s" />
        <b>{name}</b>
      </span>
      <span className="v2-pg-area__items">
        {items.map((it) => (
          <Link key={it.slug} href={`/app/conversation/${it.slug}?from=progress`} className="v2-pg-area__item" lang={lang}>
            <V2Icon name="check" size="xs" />
            {it.title}
          </Link>
        ))}
      </span>
    </li>
  );
}
