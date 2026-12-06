import "@/styles/ds/screens/v2-plan.css";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Button } from "@/components/ds";
import { PlanNote } from "@/components/parent/PlanNote";
import { PlanSection, type PlanSectionView } from "@/components/parent/PlanSections";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { DisplayTitle, StateArt, V2Icon, type AreaOrDomain } from "@/components/v2";
import { minutesOf } from "@/lib/conversation/meta";
import {
  getActiveChild,
  getActivePlan,
  getRecentSessions,
  planProgress,
  type PlanItemWithExercise,
  type PlanWithItems,
  type SessionRow,
} from "@/lib/data/parent";
import { conversationCatalog, therapistNamesFor } from "@/lib/parent/data";
import { conversationRef, planSections } from "@/lib/parent/view";
import { THERAPIST_ENABLED } from "@/lib/therapist";
import { isDomainKey } from "@/lib/v2/areas";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2.plan");
  return { title: `${t("title")} · Evolvea` };
}

/** The whole session history (the same window as Pokrok): a plan item done in July is still done. */
const FULL_HISTORY_DAYS = 3650;

/**
 * "Celý plán": the therapist's plan, a sub-screen of Cvičenia that exists ONLY for a child linked to a therapist
 * (without one it goes back to Cvičenia). Header (the plan's title, who and since when) → the therapist's note in
 * full → the items in the therapist's order. A plan item is done once: done rows say when, the rest how long they
 * take. No quotas, no ratios, no percentages, no billing.
 */
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  // B2C: no therapist plan in the parent area (lib/therapist.ts)
  if (!THERAPIST_ENABLED) redirect("/app");
  const sp = await searchParams;
  const preview = process.env.NODE_ENV !== "production" && (sp.preview === "plan" || sp.preview === "empty");
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;
  if (!child.therapist_id && !preview) redirect("/app");

  const [t, tp, tv, format, catalog, therapists] = await Promise.all([
    getTranslations("ev"),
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
    [plan, sessions] = await Promise.all([getActivePlan(child.id), getRecentSessions(child.id, FULL_HISTORY_DAYS)]);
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

  const progress = planProgress(plan, sessions);
  const sections = planSections(progress.entries);
  const date = format.dateTime(new Date(plan.created_at), { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Bratislava" });
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;

  const conversationOf = (item: PlanItemWithExercise) => {
    const ref = conversationRef(item.exercises);
    return ref ? catalog.bySlug.get(ref.slug) : undefined;
  };
  /** the colour family and icon of a plan item: its conversation area, else its legacy therapy domain */
  const areaOf = (item: PlanItemWithExercise): AreaOrDomain => {
    const domain: string = item.exercises.domain;
    return conversationRef(item.exercises)?.area ?? (isDomainKey(domain) ? domain : "stories");
  };
  const minutesLabel = (item: PlanItemWithExercise) => {
    const c = conversationOf(item);
    return c ? t("common.minutes", { n: minutesOf(c) }) : tp("home.dose.minutes", { n: item.exercises.duration_minutes });
  };

  const views: PlanSectionView[] = sections.map((s) => ({
    id: s.area ?? "all",
    area: s.area,
    name: s.area ? tv(`areas.${s.area}`) : undefined,
    items: s.entries.map((e) => {
      const conv = conversationOf(e.item);
      return {
        id: e.item.id,
        title: conv?.title || e.item.exercises.title,
        lang: conversationRef(e.item.exercises) ? langAttr : undefined,
        href: `/app/exercise/${e.item.id}?from=plan`,
        area: areaOf(e.item),
        minutes: minutesLabel(e.item),
        doneLabel: e.doneAt
          ? tp("plan.done", { date: format.dateTime(new Date(e.doneAt), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" }) })
          : undefined,
      };
    }),
  }));

  return (
    <div className="v2p">
      {back}
      <header className="v2p-head">
        <DisplayTitle as="h1" size="l">
          {plan.title?.trim() || tp("plan.fallbackTitle")}
        </DisplayTitle>
        <p className="v2-cap">{therapist ? tp("plan.from", { value: therapist, date }) : tp("plan.fromNoTherapist", { date })}</p>
      </header>

      <div className={["v2p-cols", !plan.note?.trim() && "v2p-cols--one"].filter(Boolean).join(" ")}>
        {plan.note?.trim() && (
          <div className="v2p-col">
            <PlanNote note={plan.note.trim()} />
          </div>
        )}
        <div className="v2p-col">
          {views.map((s) => (
            <PlanSection key={s.id} section={s} />
          ))}
        </div>
      </div>
    </div>
  );
}
