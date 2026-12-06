import "@/styles/ds/screens/progress-v2.css";
import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button, Group, Row } from "@/components/ds";
import ConversationSessionDetail from "@/components/parent/ConversationSessionDetail";
import { ProgressDraftRow, type DraftTitle } from "@/components/parent/ProgressDraftRow";
import { ProgressMap } from "@/components/parent/ProgressMap";
import {
  FIXTURE_DRAFT,
  fixtureGoals,
  fixtureSessions,
  previewOf,
} from "@/components/parent/ProgressPreview";
import { ProgressSheetRow } from "@/components/parent/ProgressSheetRow";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import {
  Card,
  CardHeader,
  Cover,
  DisplayTitle,
  GhostMap,
  SectionLabel,
  Sphere,
  V2Icon,
  WeekStrip,
  areaFamily,
  conversationNumber,
  type AreaKey,
  type NodeState,
  type WeekDay,
} from "@/components/v2";
import { childAge, defaultAgeFilter, recommendedNext } from "@/lib/conversation/age";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { formatKind, minutesOf } from "@/lib/conversation/meta";
import { parseConversationDetail } from "@/lib/conversation/session";
import { getGoals } from "@/lib/data/clinical";
import {
  getActiveChild,
  getActivePlan,
  getExercisesByIds,
  getRecentSessions,
  localDayKey,
  localWeekdayIndex,
  type SessionRow,
} from "@/lib/data/parent";
import { conversationCatalog } from "@/lib/parent/data";
import {
  HISTORY_PAGE,
  appDayKey,
  conversationRef,
  historyPages,
  sessionMinutes,
  visibleGoals,
} from "@/lib/parent/view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.progress")} · Evolvea` };
}

/** Rows of the "Naposledy" card before "Všetky". */
const RECENT = 6;
/** The sphere lights at most this many dots (one per finished conversation). */
const MAX_LIT = 48;

const DAY_MS = 86_400_000;
/** `YYYY-MM-DD` shifted by n days (pure calendar arithmetic, no timezone involved). */
const shiftKey = (key: string, n: number) => new Date(Date.parse(`${key}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (laterKey: string, earlierKey: string) => Math.round((Date.parse(`${laterKey}T12:00:00Z`) - Date.parse(`${earlierKey}T12:00:00Z`)) / DAY_MS);

/** The two words a legacy (therapist plan) exercise keeps for the parent: the child's plan and self-evaluation. */
type SelfEval = "great" | "ok" | "hard";
const SELF_EVALS: readonly string[] = ["great", "ok", "hard"];
function metacognitionOf(detail: SessionRow["detail"]): { strategy: string | null; selfEval: SelfEval | null } {
  const m = detail && typeof detail === "object" && !Array.isArray(detail) ? detail.metacognition : undefined;
  if (!m || typeof m !== "object" || Array.isArray(m)) return { strategy: null, selfEval: null };
  const strategy = typeof m.strategy === "string" && m.strategy.trim() ? m.strategy.trim() : null;
  const selfEval = typeof m.selfEval === "string" && SELF_EVALS.includes(m.selfEval) ? (m.selfEval as SelfEval) : null;
  return { strategy, selfEval };
}

/**
 * Pokrok (design v2 SPEC §4): a sphere header with one lit dot per finished conversation and a headline that counts
 * what the family really did (conversations and/or exercises from the therapist's plan), the map of the 20
 * conversations, the week, the latest records with an unfinished one on top, and the privacy line. No streaks,
 * scores, ratios, per-answer tallies or percentages (§0). With a connected speech therapist one card lists the goals
 * ("Na čom pracujeme"). A plan exercise's record shows only when, how long, the parent's note and the child's own
 * plan and self-evaluation: never per-item grades. Empty = a faint sphere with one amber seed and the recommended
 * first conversation.
 */
export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ history?: string | string[]; preview?: string | string[] }>;
}) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const sp = await searchParams;
  const preview = previewOf(sp.preview);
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
  const hasTherapist = preview === "filled" || preview === "none" ? false : preview === "therapist" ? true : !!child.therapist_id;
  const sep = t("common.separator");
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;

  const fixture = preview === "filled" || preview === "therapist";
  const sessions: SessionRow[] = preview === "empty" ? [] : fixture ? fixtureSessions(child.id, (slug) => catalog.bySlug.get(slug)?.title ?? slug, now) : realSessions;
  const exercises = fixture || sessions.length === 0 ? new Map() : await getExercisesByIds([...new Set(sessions.map((s) => s.exercise_id))]);

  /* the unfinished conversation (cookie mirror of the local draft; the client re-checks it) */
  const cookieHint = parseDraftHint((await cookies()).get(draftHintCookie(child.id))?.value);
  const hint = fixture || preview === "draft" ? FIXTURE_DRAFT : cookieHint;
  const forceHint = fixture || preview === "draft";
  const drafts: Record<string, DraftTitle> = Object.fromEntries(
    [...catalog.bySlug.values()].map((c) => [c.slug, { title: c.title, area: c.area, lang: langAttr }]),
  );

  /* ---------------- per session: conversation or legacy exercise */
  interface Rec {
    s: SessionRow;
    conv: ReturnType<typeof parseConversationDetail>;
    ref: { slug: string; area: AreaKey } | null;
    area: AreaKey;
  }
  const recs: Rec[] = sessions.map((s) => {
    const ex = exercises.get(s.exercise_id);
    const conv = parseConversationDetail(s.detail);
    const ref = conv ? { slug: conv.slug, area: conv.area } : conversationRef(ex);
    return { s, conv, ref, area: ref ? ref.area : ex ? areaFamily(ex.domain) : "stories" };
  });
  const doneSlugs = new Set(recs.flatMap((r) => (r.ref ? [r.ref.slug] : [])));
  const convCount = doneSlugs.size;
  const states: Partial<Record<number, NodeState>> = Object.fromEntries([...doneSlugs].map((slug) => [conversationNumber(slug), "done" as const]));
  const titles: Partial<Record<number, string>> = Object.fromEntries([...catalog.bySlug.values()].map((c) => [c.n, c.title]));
  /* distinct exercises from the therapist's plan (records that are not one of the 20 conversations) */
  const exCount = new Set(recs.flatMap((r) => (r.ref ? [] : [r.s.exercise_id]))).size;

  const privacy = <p className="v2-cap v2-note-line"><V2Icon name="lock" size="xs" />{hasTherapist ? tv("privacyTherapist") : tv("privacyOwn")}</p>;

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
        <div className="v2-pg-empty__orb" aria-hidden="true">
          <Sphere seed faint N={360} rotY={1.2} tilt={-0.35} />
        </div>
        <div className="v2-pg-empty__left">
          <div className="v2-pg-empty__txt">
            <SectionLabel>{tv("kicker", { name: child.first_name })}</SectionLabel>
            <DisplayTitle size="l" as="h1">
              {tv("empty.title")}
            </DisplayTitle>
            <p className="v2-body">{tv("empty.lede")}</p>
            <p className="v2-pg-empty__nb">
              <V2Icon name="check" size="xs" />
              {tv("empty.note")}
            </p>
          </div>
          <ProgressDraftRow childId={child.id} hint={hint} drafts={drafts} forceHint={forceHint} />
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
          <div className="v2-pg-ghost">
            <p className="v2-cap">{tv("empty.ghost")}</p>
            <GhostMap />
          </div>
        </div>
      </div>
    );
  }

  /* ================================================================ FILLED */
  /* one lit dot per distinct finished conversation, in its area: the same number as the map and as Profil.
     Exercises from a therapist's plan are counted in the headline and listed in the history. */
  const areaBySlug = new Map(recs.flatMap((r) => (r.ref ? [[r.ref.slug, r.ref.area] as const] : [])));
  const lit: AreaKey[] = [...areaBySlug.values()].slice(0, MAX_LIT);
  const convWords = () => (convCount <= 20 ? tv(`words.${convCount}`) : tv("convCount", { n: convCount }));
  const title =
    convCount > 0 && exCount > 0
      ? tv("title.mixed", { words: tv("convCount", { n: convCount }), n: exCount }) // digits for both, as on Profil
      : convCount > 0
        ? convCount <= 20
          ? tv("title.words", { words: convWords() })
          : tv("title.many", { n: convCount })
        : tv("title.exercises", { n: exCount });

  /* ---------------- week (Mon–Sun in the app timezone): one soft dot per session, no counter */
  const todayKey = localDayKey(now);
  const monday = shiftKey(todayKey, -localWeekdayIndex(now));
  const byDay = new Map<string, AreaKey[]>();
  for (const r of recs) {
    const k = appDayKey(r.s.started_at);
    byDay.set(k, [...(byDay.get(k) ?? []), r.area]);
  }
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(catalog.locale) + s.slice(1);
  const weekDays: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const key = shiftKey(monday, i);
    const at = new Date(`${key}T12:00:00Z`);
    const areas = byDay.get(key) ?? [];
    return {
      label: cap(format.dateTime(at, { weekday: "short", timeZone: "UTC" }).replace(/\.$/, "")),
      text: tv("weekDay", { day: cap(format.dateTime(at, { weekday: "long", timeZone: "UTC" })), n: areas.length }),
      areas,
      state: key === todayKey ? "today" : key > todayKey ? "future" : "past",
    };
  });
  const weekRange = format.dateTimeRange(new Date(`${monday}T12:00:00Z`), new Date(`${shiftKey(monday, 6)}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" });

  /* ---------------- history */
  const pages = sp.history === undefined ? 0 : historyPages(sp.history);
  const limit = pages === 0 ? RECENT : pages * HISTORY_PAGE;
  const shown = recs.slice(0, limit);
  const hasMore = recs.length > shown.length;
  const dayLabel = (iso: string) => {
    const diff = daysBetween(todayKey, appDayKey(iso));
    if (diff <= 0) return tv("day.today");
    if (diff === 1) return tv("day.yesterday");
    if (diff < 7) return cap(format.dateTime(new Date(iso), { weekday: "long", timeZone: "Europe/Bratislava" }));
    if (diff < 14) return tv("day.lastWeek");
    return format.dateTime(new Date(iso), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" });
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
      ? { href: `/app/conversation/${ref.slug}?from=progress`, label: tv("sheet.repeat") }
      : planItem
        ? { href: `/app/exercise/${planItem}?from=progress`, label: tv("sheet.repeatExercise") }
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
      >
        <p className="v2-cap">
          {tv("sheet.when", {
            date: format.dateTime(new Date(s.started_at), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bratislava" }),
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
          <section>
            <h3 className="v2-label">{tv("sheet.answers")}</h3>
            <ConversationSessionDetail detail={conv} />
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
        <Sphere className="v2-pg-head__orb" lit={lit} N={300} rotY={0.5} tilt={-0.3} dim={0.85} />
        <SectionLabel>{tv("kicker", { name: child.first_name })}</SectionLabel>
        <DisplayTitle size="l" as="h1">
          {title}
        </DisplayTitle>
        {convCount > 0 && <p className="v2-body">{tv("lede")}</p>}
      </header>

      <div className="v2-pg-grid">
        <div className="v2-pg-col">
          <Card as="section" pad aria-labelledby="pg-map" className="v2-pg-mapcard">
            <CardHeader>
              <h2 id="pg-map" className="v2-title">
                {tv("mapTitle")}
              </h2>
            </CardHeader>
            <ProgressMap states={states} titles={titles} childId={child.id} hint={hint} forceHint={forceHint} />
          </Card>
        </div>

        <div className="v2-pg-col">
          <Card as="section" pad aria-labelledby="pg-week">
            <CardHeader>
              <h2 id="pg-week" className="v2-title">
                {tv("weekTitle")}
              </h2>
              <span className="v2-cap">{weekRange}</span>
            </CardHeader>
            <WeekStrip days={weekDays} label={tv("weekTitle")} />
          </Card>

          {shownGoals.length > 0 && (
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
                                title={<span lang={ref ? langAttr : undefined}>{(ref && catalog.bySlug.get(ref.slug)?.title) || pi.exercises.title}</span>}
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
          )}
        </div>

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
            <ProgressDraftRow childId={child.id} hint={hint} drafts={drafts} forceHint={forceHint} />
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
