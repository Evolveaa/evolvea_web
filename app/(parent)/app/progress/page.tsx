import "@/styles/ds/screens/progress.css";
import Link from "next/link";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import {
  Button,
  DayHeader,
  EmptyState,
  Group,
  Icon,
  Row,
  SectionHeader,
  SettingsRow,
  StatStrip,
  Tag,
  TierBar,
  TierLegend,
} from "@/components/ds";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { MetaParts } from "@/components/parent/MetaParts";
import { SheetRow } from "@/components/parent/SheetRow";
import SessionDetail, { hasSessionDetail } from "@/components/therapist/SessionDetail";
import { parseConversationDetail } from "@/lib/conversation/session";
import { getGoals } from "@/lib/data/clinical";
import { getConversationProgress } from "@/lib/data/conversation";
import {
  buildWeekOverview,
  getActiveChild,
  getActivePlan,
  getExercisesByIds,
  getLastSessionAt,
  getRecentSessions,
  groupSessionsByDay,
  trickyByExercise,
  type SessionRow,
} from "@/lib/data/parent";
import { conversationCatalog } from "@/lib/parent/data";
import {
  HISTORY_PAGE,
  conversationRef,
  goalStatus,
  historyPages,
  repeatLabels,
  sessionMinutes,
  visibleGoals,
} from "@/lib/parent/view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.progress")} · Evolvea` };
}

/**
 * Pokrok (REDESIGN §1.5, DESIGN-WEB §3.2, mockup c): stat strip, the therapist's
 * plan and goals (status words, never numbers), "Oplatí sa zopakovať",
 * history by day with tier bars for conversations, privacy line. No scores,
 * percentages, streaks or rings for parents (D5).
 */
export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ history?: string | string[] }> }) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const [sp, t, tp, td, format, sessions, plan, goals, progress, catalog, lastSessionAt] = await Promise.all([
    searchParams,
    getTranslations("ev"),
    getTranslations("evParent"),
    getTranslations("domains"),
    getFormatter(),
    getRecentSessions(child.id, 90),
    getActivePlan(child.id),
    getGoals(child.id),
    getConversationProgress(child.id),
    conversationCatalog(),
    getLastSessionAt(child.id),
  ]);
  const exercises = await getExercisesByIds(sessions.map((s) => s.exercise_id));
  const now = new Date();
  const week = buildWeekOverview(plan, sessions, now);
  const planItemByExercise = new Map((plan?.plan_items ?? []).map((pi) => [pi.exercise_id, pi.id]));
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;
  const sep = t("common.separator");
  const dateShort = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "numeric" });

  /* ---------------- goals */
  const shownGoals = visibleGoals(goals, now);
  const domainOf = (id: string) => exercises.get(id)?.domain;

  /* ---------------- repeat */
  const tricky = trickyByExercise(sessions, exercises, 3);

  /* ---------------- history */
  const pages = historyPages(sp.history);
  const shown = sessions.slice(0, pages * HISTORY_PAGE);
  const days = groupSessionsByDay(shown, now);
  const hasMore = sessions.length > shown.length;
  const dayLabel = (iso: string, isToday: boolean, isYesterday: boolean) => {
    if (isToday) return t("progress.today");
    if (isYesterday) return t("progress.yesterday");
    const s = format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long" });
    return s.charAt(0).toLocaleUpperCase(catalog.locale) + s.slice(1);
  };
  const historyRow = (s: SessionRow) => {
    const ex = exercises.get(s.exercise_id);
    const conv = parseConversationDetail(s.detail);
    const ref = conv ? { slug: conv.slug, area: conv.area } : conversationRef(ex);
    const title = (ref && catalog.bySlug.get(ref.slug)?.title) || ex?.title || "—";
    const label = ref ? t(`area.${ref.area}.name`) : ex ? td(ex.domain) : "";
    const time = format.dateTime(new Date(s.started_at), { hour: "2-digit", minute: "2-digit" });
    const min = sessionMinutes(s);
    const repeatHref = ref
      ? `/app/conversation/${ref.slug}`
      : planItemByExercise.has(s.exercise_id)
        ? `/app/exercise/${planItemByExercise.get(s.exercise_id)}`
        : null;
    const detailed = hasSessionDetail(s.detail);
    return (
      <SheetRow
        key={s.id}
        title={<span lang={ref ? langAttr : undefined}>{title}</span>}
        meta={<MetaParts parts={[time, label, t("common.minutes", { n: min })]} sep={sep} />}
        trailing={conv ? <TierBar size="sm" counts={conv.counts} /> : "chevron"}
        sheetTitle={<span lang={ref ? langAttr : undefined}>{title}</span>}
      >
        <div className="progress-sheet">
          <p className="t-foot t-soft">
            {tp("progress.sheet.meta", {
              date: format.dateTime(new Date(s.started_at), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
              min,
            })}
          </p>
          {conv && (
            <div className="progress-sheet__bar">
              <TierBar counts={conv.counts} />
              <TierLegend />
            </div>
          )}
          {s.parent_note && (
            <section className="progress-sheet__note">
              <h3 className="t-over">{tp("progress.sheet.parentNote")}</h3>
              <p className="t-body">„{s.parent_note}“</p>
            </section>
          )}
          {detailed ? (
            <div className="progress-sheet__detail">
              <SessionDetail detail={s.detail} scoreCorrect={null} scoreTotal={null} viewer="parent" />
            </div>
          ) : (
            !s.parent_note && <p className="t-callout t-soft progress-sheet__empty">{tp("progress.sheet.noDetail")}</p>
          )}
          {repeatHref && (
            <div className="progress-sheet__actions">
              <Button href={repeatHref}>{tp("progress.sheet.repeat")}</Button>
            </div>
          )}
        </div>
      </SheetRow>
    );
  };

  const triedTotal = catalog.list.length;
  /* /app has something to start only with a plan or published conversations; otherwise no action (it would loop to an empty home) */
  const canStart = catalog.list.length > 0 || (!!plan && week.all.length > 0);
  const planSection = plan ? (
    <section aria-labelledby="progress-plan">
      <SectionHeader id="progress-plan" title={tp("progress.plan")} />
      <Group list labelledBy="progress-plan">
        <SettingsRow
          label={tp("progress.thisWeek")}
          value={<span className="ds-num">{t("common.nOfTotal", { n: week.doneTotal, total: week.targetTotal })}</span>}
          href="/app/plan"
        />
      </Group>
    </section>
  ) : null;

  const goalsSection =
    shownGoals.length > 0 ? (
      <section aria-labelledby="progress-goals">
        <SectionHeader
          id="progress-goals"
          title={tp("progress.goals")}
          aside={<span className="t-foot t-soft">{tp("progress.goalsCount", { n: shownGoals.length })}</span>}
        />
        <Group list labelledBy="progress-goals">
          {shownGoals.map((g) => {
            const achieved = g.status === "achieved";
            const status = achieved ? null : goalStatus(g, sessions, domainOf, now);
            const meta = [
              td(g.domain),
              achieved && g.achieved_at
                ? tp("progress.goalDone", { date: dateShort(g.achieved_at) })
                : g.target_date
                  ? tp("progress.goalDue", { date: dateShort(g.target_date) })
                  : null,
            ]
              .filter(Boolean)
              .join(sep);
            const feeds = (plan?.plan_items ?? []).filter((pi) => pi.exercises.domain === g.domain);
            return (
              <SheetRow
                key={g.id}
                title={g.title}
                meta={meta}
                trailing={achieved ? "check" : status ? <Tag>{tp(`progress.goalStatus.${status}`)}</Tag> : "chevron"}
                trailingLabel={achieved ? tp("progress.goalDoneLabel") : undefined}
                sheetTitle={g.title}
                className="progress-goal"
              >
                <div className="progress-sheet">
                  <p className="t-foot t-soft">{meta}</p>
                  {(status || achieved) && (
                    <p className="progress-sheet__status">
                      <span className="t-foot t-soft">{tp("progress.goalSheet.status")}</span>
                      <Tag>{achieved ? tp("progress.goalDoneLabel") : tp(`progress.goalStatus.${status!}`)}</Tag>
                    </p>
                  )}
                  <h3 className="t-section progress-sheet__h">{tp("progress.goalSheet.feeds")}</h3>
                  {feeds.length > 0 ? (
                    <Group list>
                      {feeds.map((pi) => {
                        const ref = conversationRef(pi.exercises);
                        return (
                          <Row
                            key={pi.id}
                            href={`/app/exercise/${pi.id}`}
                            title={<span lang={ref ? langAttr : undefined}>{(ref && catalog.bySlug.get(ref.slug)?.title) || pi.exercises.title}</span>}
                            meta={tp("plan.itemMeta", { n: pi.times_per_week, count: week.all.find((e) => e.item.id === pi.id)?.doneThisWeek ?? 0 })}
                            wrap
                          />
                        );
                      })}
                    </Group>
                  ) : (
                    <p className="t-callout t-soft">{tp("progress.goalSheet.noItems")}</p>
                  )}
                  <div className="progress-sheet__actions">
                    <Button variant="secondary" href="/app/messages">
                      {tp("progress.goalSheet.write")}
                    </Button>
                  </div>
                </div>
              </SheetRow>
            );
          })}
        </Group>
        <p className="t-foot t-soft progress-hint">{tp("progress.goalsHint")}</p>
      </section>
    ) : null;

  return (
    <div className="progress pa-screen-end">
      <header className="progress-head">
        <h1 className="t-large pa-title">{t("progress.title")}</h1>
        <p className="t-body t-soft pa-lead">{tp("progress.intro")}</p>
      </header>

      {sessions.length > 0 && (
        <StatStrip
          className="progress-stats"
          label={tp("progress.statsLabel")}
          items={[
            { value: sessions.length, label: tp("progress.statSessions", { n: sessions.length }) },
            ...(catalog.list.length > 0
              ? [{ value: progress.size, of: tp("progress.statOf", { total: triedTotal }), label: tp("progress.statTried") }]
              : []),
          ]}
        />
      )}

      {(planSection || goalsSection) && (
        <div className="progress-aside">
          {planSection}
          {goalsSection}
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="progress-empty">
          <EmptyState
            icon="bars"
            title={t(lastSessionAt ? "progress.emptyOld.title" : "progress.empty.title")}
            body={
              lastSessionAt
                ? t("progress.emptyOld.body", { date: format.dateTime(new Date(lastSessionAt), { day: "numeric", month: "long", year: "numeric" }) })
                : t("progress.empty.body")
            }
            action={canStart ? { label: t("progress.empty.action"), href: "/app" } : undefined}
          />
        </div>
      ) : (
        <>
          {tricky.length > 0 && (
            <section className="progress-repeat" aria-labelledby="progress-repeat">
              <SectionHeader id="progress-repeat" title={tp("progress.repeat")} />
              <Group list labelledBy="progress-repeat">
                {tricky.map((te) => {
                  const ex = exercises.get(te.exerciseId);
                  if (!ex) return null;
                  const pi = planItemByExercise.get(te.exerciseId);
                  const words = repeatLabels(te.labels);
                  return (
                    <Row
                      key={te.exerciseId}
                      href={pi ? `/app/exercise/${pi}` : undefined}
                      title={ex.title}
                      meta={<MetaParts parts={words.length > 0 ? words : [td(ex.domain)]} sep={sep} />}
                      wrap
                    />
                  );
                })}
              </Group>
            </section>
          )}

          <section className="progress-history" aria-labelledby="progress-history">
            <SectionHeader id="progress-history" title={t("progress.history")} aside={<TierLegend />} />
            {days.map((d) => (
              <div key={d.dayKey} className="progress-day">
                <DayHeader id={`progress-day-${d.dayKey}`}>{dayLabel(d.sessions[0].started_at, d.isToday, d.isYesterday)}</DayHeader>
                <Group list labelledBy={`progress-day-${d.dayKey}`}>{d.sessions.map(historyRow)}</Group>
              </div>
            ))}
            {hasMore && (
              <Link href={`/app/progress?history=${pages + 1}`} scroll={false} className="link progress-more">
                {tp("progress.historyOlder")}
              </Link>
            )}
          </section>
        </>
      )}

      <p className="t-foot t-soft progress-privacy">
        <Icon name="lock" size={16} />
        <span>{tp("progress.privacy")}</span>
      </p>
    </div>
  );
}
