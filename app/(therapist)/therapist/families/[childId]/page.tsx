import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import MessageThread from "@/components/app/MessageThread";
import { Avatar, Button, EmptyState, Icon, SectionHeader, StatStrip, Tag, TierBar, TierGlyph } from "@/components/ds";
import { CellTitle, DataTable, type TableRow } from "@/components/therapist/DataTable";
import GoalsPanel from "@/components/therapist/GoalsPanel";
import NotesPanel from "@/components/therapist/NotesPanel";
import PageHeader from "@/components/therapist/PageHeader";
import SessionDetail, { hasSessionDetail } from "@/components/therapist/SessionDetail";
import Sparkline from "@/components/therapist/Sparkline";
import { accessState, trialDaysLeft } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { childAge } from "@/lib/conversation/age";
import { TIERS } from "@/lib/conversation/types";
import { getGoals, getTherapistNotes } from "@/lib/data/clinical";
import { getThread } from "@/lib/data/messages";
import {
  buildWeekOverview,
  domainStats,
  getActivePlan,
  getExercisesByIds,
  getSubscription,
  localDayKey,
  trickyItems,
  type SessionRow,
} from "@/lib/data/parent";
import { getChildSessions, getFamilyChild } from "@/lib/data/therapist";
import { getSessionProfile } from "@/lib/data/user";
import type { ExerciseDomain } from "@/lib/exercises/types";
import { conversationOf, summarizeConversations } from "@/lib/therapist/conversation";
import { contentFacts } from "@/lib/therapist/library";

/** UTC timestamp of a YYYY-MM-DD day key — free of the server's time zone. */
function dayStamp(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

export default async function FamilyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ childId: string }>;
  searchParams: Promise<{ history?: string }>;
}) {
  const billing = await billingOn();
  const { childId } = await params;
  const { history } = await searchParams;
  const [t, tt, te, td, format] = await Promise.all([
    getTranslations("therapist"),
    getTranslations("evTherapist.detail"),
    getTranslations("ev"),
    getTranslations("domains"),
    getFormatter(),
  ]);

  const [session, family] = await Promise.all([getSessionProfile(), getFamilyChild(childId)]);
  if (!session || !family) notFound();
  const { child, parentName } = family;

  const [sessions, plan, sub, thread, goals, notes] = await Promise.all([
    getChildSessions(childId),
    getActivePlan(childId),
    getSubscription(childId),
    getThread(childId),
    getGoals(childId),
    getTherapistNotes(childId),
  ]);

  const exercises = await getExercisesByIds(sessions.map((s) => s.exercise_id));

  const now = new Date();
  const todayKey = localDayKey(now);
  const yesterdayKey = localDayKey(new Date(now.getTime() - 86_400_000));

  // current 14-day mean % per domain — feeds goal progress
  const since14 = now.getTime() - 14 * 86_400_000;
  const recent14 = sessions.filter((s) => new Date(s.started_at).getTime() >= since14);
  const domainPct: Partial<Record<ExerciseDomain, number>> = {};
  for (const st of domainStats(recent14, exercises)) if (st.avgPct !== null) domainPct[st.domain] = st.avgPct;

  // home-practice summary since the newest clinical note (notes are newest-first);
  // noted_on is a YYYY-MM-DD date — compare via the shared app-timezone day key
  const lastNotedOn = notes[0]?.noted_on ?? null;
  let sinceLastNote: { sessions: number; avgPct: number | null; days: number } | null = null;
  if (lastNotedOn) {
    const after = sessions.filter((s) => localDayKey(s.started_at) >= lastNotedOn);
    const scoredAfter = after.filter((s) => s.score_total && s.score_total > 0 && s.score_correct !== null);
    const pct =
      scoredAfter.length > 0
        ? Math.round(scoredAfter.reduce((n, s) => n + (100 * (s.score_correct ?? 0)) / (s.score_total ?? 1), 0) / scoredAfter.length)
        : null;
    sinceLastNote = {
      sessions: after.length,
      avgPct: pct,
      days: Math.max(0, Math.round((dayStamp(todayKey) - dayStamp(lastNotedOn)) / 86_400_000)),
    };
  }

  const historyCount = Math.min(Math.max(Number.parseInt(history ?? "", 10) || 20, 20), 200);
  const stats = domainStats(sessions, exercises).sort((a, b) => b.sessions - a.sessions);
  const tricky = trickyItems(sessions, exercises);
  const subState = accessState(sub);
  // conversation sessions carry no score (D4); the guard on score_correct keeps that explicit
  const scored = sessions.filter((s) => s.score_total && s.score_total > 0 && s.score_correct !== null);
  const avgPct =
    scored.length > 0
      ? Math.round(scored.reduce((n, s) => n + (100 * (s.score_correct ?? 0)) / (s.score_total ?? 1), 0) / scored.length)
      : null;
  const hasUnread = thread.some((m) => m.read_at === null && m.sender_id !== session.profile.id);
  const unreadCount = thread.filter((m) => m.read_at === null && m.sender_id !== session.profile.id && m.kind === "message").length;
  const conv = summarizeConversations(sessions);
  const age = childAge(child.birth_year);

  const week = buildWeekOverview(plan, sessions as SessionRow[], now);
  const weekByItem = new Map(week.all.map((e) => [e.item.id, e]));

  const subText =
    subState === "trial" && sub ? tt("subTrial", { n: trialDaysLeft(sub) }) : t(`subState.${subState}`);

  const fmtDate = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "numeric" });
  const fmtTime = (iso: string) => format.dateTime(new Date(iso), { hour: "2-digit", minute: "2-digit" });
  const whenLabel = (iso: string) => {
    const key = localDayKey(iso);
    if (key === todayKey) return `${te("progress.today")} ${fmtTime(iso)}`;
    if (key === yesterdayKey) return `${te("progress.yesterday")} ${fmtTime(iso)}`;
    return cap(format.dateTime(new Date(iso), { weekday: "short", day: "numeric", month: "numeric" }));
  };
  const deltaText = (d: number | null) =>
    d === null ? "—" : d === 0 ? tt("deltaFlat") : d > 0 ? tt("deltaPts", { n: `+${d}` }) : tt("deltaPts", { n: `−${Math.abs(d)}` });

  const domainRows: TableRow[] = stats.map((s) => ({
    key: s.domain,
    cells: {
      domain: <span className="tp-cell-title">{td(s.domain)}</span>,
      sessions: <span className="ds-num">{s.sessions}</span>,
      avg: <span className="ds-num">{s.avgPct !== null ? `${s.avgPct} %` : "—"}</span>,
      trend: (
        <Sparkline
          values={s.trend}
          label={s.trend.length >= 3 ? tt("sparkLabel", { from: s.trend[0], to: s.trend[s.trend.length - 1] }) : ""}
        />
      ),
      delta: <span className="tp-soft">{deltaText(s.delta)}</span>,
    },
  }));

  const visible = sessions.slice(0, historyCount);

  return (
    <>
      <PageHeader
        back={{ href: "/therapist", label: t("backToFamilies") }}
        lead={<Avatar name={child.first_name} size={56} />}
        title={child.first_name}
        lede={[age !== null ? te("count.years", { n: age }) : null, tt("parentLine", { name: parentName }), billing ? subText : null].filter(Boolean).join(" · ")}
        actions={
          <>
            <Button href={`/therapist/families/${childId}/report`} variant="secondary" size="compact" icon="print" block={false}>
              {tt("report")}
            </Button>
            <Button href={`/therapist/families/${childId}/plan`} size="compact" block={false}>
              {plan ? t("editPlan") : t("createPlan")}
            </Button>
          </>
        }
      />

      <div className="tp-detail">
        <div className="tp-detail__main">
          <StatStrip
            items={[
              { value: sessions.length, label: t("statSessions90") },
              { value: avgPct ?? "—", of: avgPct !== null ? "%" : undefined, label: t("statAvg") },
              { value: sessions.reduce((n, s) => n + s.hints_used, 0), label: t("statHints") },
              { value: conv.sessions, label: tt("statConversations", { n: conv.sessions }) },
            ]}
          />

          {/* ── Oblasti rozvoja ── */}
          <section aria-labelledby="fd-domains">
            <SectionHeader
              id="fd-domains"
              title={t("domainsSection")}
              aside={<span className="t-foot t-soft">{tt("last90")}</span>}
            />
            {stats.length === 0 ? (
              <p className="tp-empty-line t-callout t-soft">{t("noDataYet")}</p>
            ) : (
              <DataTable
                labelledBy="fd-domains"
                columns={[
                  { key: "domain", label: tt("colDomain"), width: "minmax(0, 1.6fr)" },
                  { key: "sessions", label: tt("colSessions"), width: "76px", align: "end" },
                  { key: "avg", label: tt("colAvg"), width: "72px", align: "end" },
                  { key: "trend", label: tt("colTrend"), width: "88px", narrow: "hide" },
                  { key: "delta", label: tt("colDelta"), width: "minmax(0, 1fr)", align: "end", narrow: "hide" },
                ]}
                rows={domainRows}
              />
            )}
          </section>

          {/* ── Rozhovory rodič–dieťa ── */}
          {conv.sessions > 0 && (
            <section aria-labelledby="fd-conv">
              <SectionHeader
                id="fd-conv"
                title={tt("conversations")}
                aside={
                  <span className="t-foot t-soft">
                    {tt("conversationsCount", { sessions: conv.sessions, questions: conv.questions })}
                  </span>
                }
              />
              <div className="group tp-conv">
                <TierBar counts={conv.counts} />
                <ul className="tp-legend">
                  {TIERS.map((k) => (
                    <li key={k}>
                      <TierGlyph tier={k} size={12} />
                      <span>{te(`tier.${k}.name`)}</span>
                      <span className="ds-num tp-legend__n">{conv.counts[k]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {/* ── Čo robí problém ── */}
          {tricky.length > 0 && (
            <section aria-labelledby="fd-tricky">
              <SectionHeader id="fd-tricky" title={t("trickySection")} />
              <p className="t-callout t-soft tp-lead">{t("trickyLead")}</p>
              <ul className="group group--dividers tp-tricky">
                {tricky.map((it) => (
                  <li key={`${it.kind}:${it.label}`}>
                    <span className="tp-tricky__label" title={it.label}>
                      {it.label}
                    </span>
                    <span className="tp-soft ds-num">
                      {it.domain ? `${td(it.domain)} · ` : ""}
                      {t("trickyMisses", { count: it.misses })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ── Posledné cvičenia ── */}
          <section aria-labelledby="fd-history">
            <SectionHeader id="fd-history" title={t("sessionsSection")} />
            {sessions.length === 0 ? (
              <p className="tp-empty-line t-callout t-soft">{t("noDataYet")}</p>
            ) : (
              <>
                <ul className="group group--dividers tp-history">
                  {visible.map((s) => {
                    const ex = exercises.get(s.exercise_id);
                    const detail = conversationOf(s);
                    const facts = ex ? contentFacts(ex.content, ex.is_builtin) : null;
                    const isConv = detail !== null || facts?.kind === "conversation";
                    const expandable = hasSessionDetail(s.detail) || !!s.parent_note;
                    const minutes = s.duration_seconds && s.duration_seconds > 0 ? Math.max(1, Math.round(s.duration_seconds / 60)) : null;
                    const scoredRow = !!s.score_total && s.score_total > 0 && s.score_correct !== null;
                    const area = detail ? te(`area.${detail.area}.name`) : ex ? td(ex.domain) : "";
                    const metaParts = [
                      area,
                      detail
                        ? te("count.questions", { n: detail.answers.length })
                        : t(`supportShort.${s.support_level}`),
                      minutes !== null ? te("common.minutes", { n: minutes }) : null,
                    ].filter(Boolean);
                    const head = (
                      <>
                        <span className="tp-sess__when">{whenLabel(s.started_at)}</span>
                        <span className="tp-sess__main">
                          <span className="tp-sess__title">
                            {ex?.title ?? "—"}
                            {isConv && <Tag className="tp-tag">{tt("tagConversation")}</Tag>}
                          </span>
                          <span className="tp-sess__meta">{metaParts.join(" · ")}</span>
                        </span>
                        <span className="tp-sess__result">
                          {detail ? (
                            <TierBar counts={detail.counts} size="sm" />
                          ) : scoredRow ? (
                            <span>
                              <span className="ds-num">
                                {s.score_correct} / {s.score_total}
                              </span>
                              {s.hints_used > 0 && (
                                <span className="tp-soft">
                                  {" · "}
                                  {tt("hints", { n: s.hints_used })}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="tp-soft">{te("exercise.done")}</span>
                          )}
                        </span>
                        {expandable ? <Icon name="chevron-down" size={20} className="tp-sess__chev" /> : <span className="tp-sess__chev" aria-hidden="true" />}
                      </>
                    );
                    return (
                      <li key={s.id}>
                        {expandable ? (
                          <details className="tp-sess">
                            <summary>{head}</summary>
                            <div className="tp-sess__detail">
                              <SessionDetail detail={s.detail} scoreCorrect={s.score_correct} scoreTotal={s.score_total} />
                              {s.parent_note && (
                                <p className="tp-sess__note">
                                  <span className="tp-sess__note-k">{tt("parentNote")}</span> {s.parent_note}
                                </p>
                              )}
                            </div>
                          </details>
                        ) : (
                          <div className="tp-sess tp-sess--static">
                            <div className="tp-sess__head">{head}</div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {sessions.length > historyCount && (
                  <p className="tp-more">
                    <Link href={`/therapist/families/${childId}?history=${historyCount + 20}`} className="tp-link" scroll={false}>
                      {t("showMoreSessions", { count: sessions.length - historyCount })}
                    </Link>
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        <aside className="tp-detail__aside" aria-label={tt("asideLabel")}>
          {/* ── Aktuálny plán ── */}
          <section aria-labelledby="fd-plan">
            <SectionHeader
              id="fd-plan"
              flush
              title={t("planSection")}
              aside={
                <Link href={`/therapist/families/${childId}/plan`} className="tp-link">
                  {plan ? tt("edit") : t("createPlan")}
                </Link>
              }
            />
            {!plan ? (
              <EmptyState icon="calendar" title={t("noPlanTitle")} body={t("noPlanLead")} />
            ) : (
              <ul className="group group--dividers tp-plan">
                <li className="tp-plan__head">
                  <p className="tp-plan__title">{plan.title}</p>
                  <p className="tp-plan__meta">
                    {t("planSince", { date: fmtDate(plan.created_at) })} · {tt("weekDone", { done: week.doneTotal, total: week.targetTotal })}
                  </p>
                </li>
                {plan.plan_items.map((item) => {
                  const entry = weekByItem.get(item.id);
                  const itemIsConv = contentFacts(item.exercises.content, item.exercises.is_builtin).kind === "conversation";
                  return (
                    <li key={item.id} className="tp-plan__row">
                      <span className="tp-plan__text">
                        <span className="tp-plan__row-title">{item.exercises.title}</span>
                        <span className="tp-plan__row-meta">
                          {item.times_per_week}× ·{" "}
                          {itemIsConv ? tt("tagConversationLower") : t(`supportShort.${item.support_level}`)}
                        </span>
                      </span>
                      <span className="tp-plan__done ds-num">
                        {te("common.nOfTotal", { n: Math.min(entry?.doneThisWeek ?? 0, item.times_per_week), total: item.times_per_week })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <GoalsPanel childId={childId} goals={goals} domainPct={domainPct} />

          <section aria-labelledby="fd-msg">
            <SectionHeader
              id="fd-msg"
              title={t("messagesSection")}
              aside={unreadCount > 0 ? <span className="t-foot t-accent tp-new">{tt("newMessages", { n: unreadCount })}</span> : undefined}
            />
            <div className="group tp-thread-card">
              <MessageThread
                childId={childId}
                myId={session.profile.id}
                messages={thread}
                hasUnread={hasUnread}
                now={now.toISOString()}
                otherName={parentName}
                viewer="therapist"
              />
            </div>
          </section>

          <NotesPanel childId={childId} notes={notes} sinceLastNote={sinceLastNote} />
        </aside>
      </div>
    </>
  );
}
