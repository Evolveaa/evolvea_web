import "@/styles/ds/screens/v2-plan.css";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button } from "@/components/ds";
import { PlanNote } from "@/components/parent/PlanNote";
import { PlanGroup, PlanRhythm, PlanWeekCard, type PlanGroupView, type RhythmDay } from "@/components/parent/PlanSections";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { DisplayTitle, SectionLabel, StateArt, V2Icon, WeekStrip, areaFamily, type AreaKey, type AreaOrDomain, type WeekDay } from "@/components/v2";
import {
  appWeekdayIndex,
  buildWeekOverview,
  buildWeeklyRhythm,
  getActiveChild,
  getActivePlan,
  getRecentSessions,
  localDayKey,
  type PlanItemWithExercise,
  type PlanWithItems,
  type SessionRow,
} from "@/lib/data/parent";
import { conversationCatalog, therapistNamesFor } from "@/lib/parent/data";
import { conversationRef, planGroups } from "@/lib/parent/view";
import { isDomainKey } from "@/lib/v2/areas";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2.plan");
  return { title: `${t("title")} · Evolvea` };
}

/**
 * "Celý plán" (Design v2): the therapist's plan, a sub-screen of Cvičenia that exists ONLY for a child linked to a
 * therapist (without one it goes back to Cvičenia). Header, the therapist's note as a quote, a week strip (one dot
 * per conversation, in its area colour), the plan grouped by area as closed lists, and the recommended rhythm in a
 * closed card. No ratios, no percentages, no billing.
 */
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const sp = await searchParams;
  const preview = process.env.NODE_ENV !== "production" && (sp.preview === "plan" || sp.preview === "empty");
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;
  if (!child.therapist_id && !preview) redirect("/app");

  const [tp, tv, format, catalog, therapists] = await Promise.all([
    getTranslations("evParent"),
    getTranslations("evV2"),
    getFormatter(),
    conversationCatalog(),
    therapistNamesFor([child]),
  ]);

  let plan: PlanWithItems | null;
  let sessions: SessionRow[];
  let therapist: string | undefined;
  if (preview) {
    const { previewPlan } = await import("./preview");
    const p = previewPlan();
    ({ plan, sessions, therapist } = p);
    if (sp.preview === "empty") plan = null;
  } else {
    [plan, sessions] = await Promise.all([getActivePlan(child.id), getRecentSessions(child.id)]);
    therapist = plan ? (therapists.get(plan.therapist_id) ?? (child.therapist_id ? therapists.get(child.therapist_id) : undefined)) : undefined;
  }

  const back = (
    <Link href="/app" className="v2p-back">
      <V2Icon name="arrowL" size="s" />
      {tp("back.exercises")}
    </Link>
  );

  if (!plan) {
    return (
      <div className="v2p v2p--empty">
        {back}
        <div className="v2p-empty">
          <StateArt name="plan-empty" />
          <DisplayTitle as="h1" size="m">
            {tp("plan.empty.title")}
          </DisplayTitle>
          <p className="v2-body">{tp("plan.empty.bodyBare")}</p>
          <Button variant="secondary" href="/app" block={false}>
            {tv("plan.emptyAction")}
          </Button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const week = buildWeekOverview(plan, sessions, now);
  const groups = planGroups(week.all);
  const rhythm = buildWeeklyRhythm(week.all);
  const todayIdx = appWeekdayIndex(now);
  const date = format.dateTime(new Date(plan.created_at), { day: "numeric", month: "long", year: "numeric" });
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;

  const titleOf = (item: PlanItemWithExercise) => {
    const conv = conversationRef(item.exercises);
    return (conv && catalog.bySlug.get(conv.slug)?.title) || item.exercises.title;
  };
  const langOf = (item: PlanItemWithExercise) => (conversationRef(item.exercises) ? langAttr : undefined);
  /** the colour family and icon of a plan item: its conversation area, else its legacy therapy domain */
  const areaOf = (item: PlanItemWithExercise): AreaOrDomain => {
    const domain: string = item.exercises.domain;
    return conversationRef(item.exercises)?.area ?? (isDomainKey(domain) ? domain : "stories");
  };

  /* ---- week strip: one dot per session of a plan exercise, by weekday of this week */
  const monday = new Date(now);
  monday.setDate(monday.getDate() - todayIdx);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  const dayKeys = DAYS.map((_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return localDayKey(d);
  });
  const itemByExercise = new Map(plan.plan_items.map((i) => [i.exercise_id, i]));
  const sessionsOn = (i: number) => sessions.filter((s) => localDayKey(s.started_at) === dayKeys[i] && itemByExercise.has(s.exercise_id));
  const dayName = (i: number) => tp(`plan.days.${DAYS[i]}`);
  const days: WeekDay[] = DAYS.map((d, i) => {
    const on = sessionsOn(i);
    return {
      label: tv(`plan.dayShort.${d}`),
      text: tv("plan.dayText", { day: dayName(i), n: on.length }),
      areas: on.map((s) => areaFamily(areaOf(itemByExercise.get(s.exercise_id)!)) as AreaKey),
      state: i < todayIdx ? "past" : i === todayIdx ? "today" : "future",
    };
  });
  /** weekday label of the latest session of an exercise this week ("Dnes", "Streda") */
  const lastDay = (exerciseId: string) => {
    for (let i = todayIdx; i >= 0; i--) if (sessionsOn(i).some((s) => s.exercise_id === exerciseId)) return i === todayIdx ? tp("plan.today") : dayName(i);
    return undefined;
  };

  /* ---- groups */
  const groupViews: PlanGroupView[] = groups.map((g) => {
    const key = g.key.kind === "domain" ? g.key.domain : g.key.area;
    return {
      id: `${g.key.kind}-${key}`,
      area: key as AreaOrDomain,
      name: g.key.kind === "domain" ? tv(`domains.${g.key.domain}`) : tv(`areas.${g.key.area}`),
      open: groups.length === 1,
      items: g.entries.map((e) => ({
        id: e.item.id,
        title: titleOf(e.item),
        lang: langOf(e.item),
        href: `/app/exercise/${e.item.id}`,
        // the target only, never next to this week's count (no "x z y", SPEC §0.3); once met: a check with the day
        meta: tp("plan.perWeek", { n: e.target }),
        doneDay: e.doneThisWeek >= e.target ? lastDay(e.item.exercise_id) : undefined,
        area: areaOf(e.item),
      })),
    };
  });

  const rhythmDays: RhythmDay[] = rhythm.map((items, i) => ({
    key: DAYS[i],
    name: dayName(i),
    today: i === todayIdx,
    titles: items.map((it) => ({ id: it.id, title: titleOf(it), lang: langOf(it) })),
  }));

  return (
    <div className="v2p">
      {back}
      <header className="v2p-head">
        <SectionLabel>{plan.title || tv("plan.kicker")}</SectionLabel>
        <DisplayTitle as="h1" size="l">
          {tv("plan.title")}
        </DisplayTitle>
        <p className="v2-cap">{tp("plan.fromNoTherapist", { date })}</p>
      </header>

      <div className="v2p-cols">
        <div className="v2p-col">
          {plan.note && <PlanNote name={therapist} label={tv("plan.kicker")} note={plan.note} />}
          <PlanWeekCard title={tv("plan.weekLabel")} range={format.dateTimeRange(monday, sunday, { day: "numeric", month: "long" })}>
            <WeekStrip days={days} label={tv("plan.weekLabel")} />
          </PlanWeekCard>
          <PlanRhythm days={rhythmDays} />
        </div>
        <div className="v2p-col">
          {groupViews.map((g) => (
            <PlanGroup key={g.id} group={g} />
          ))}
        </div>
      </div>
    </div>
  );
}
