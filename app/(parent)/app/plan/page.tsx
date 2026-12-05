import "@/styles/ds/screens/plan.css";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { DayHeader, Disclosure, EmptyState, Group, Note, Row, SectionHeader, Tag } from "@/components/ds";
import { BackLink } from "@/components/parent/BackLink";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { canPractise } from "@/lib/billing";
import {
  appWeekdayIndex,
  buildWeekOverview,
  buildWeeklyRhythm,
  getActiveChild,
  getActivePlan,
  getRecentSessions,
  getSubscription,
  type PlanItemWithExercise,
} from "@/lib/data/parent";
import { conversationCatalog, therapistNamesFor } from "@/lib/parent/data";
import { conversationRef, planGroups } from "@/lib/parent/view";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent");
  return { title: `${t("plan.title")} · Evolvea` };
}

/**
 * Celý plán (REDESIGN §1.4): the therapist's plan as a sub-screen of Cvičenia.
 * Note, "Tento týždeň N z M" (no percentage), items grouped by domain (area for
 * conversations), and the recommended weekly rhythm in a disclosure.
 */
export default async function PlanPage() {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const [t, tp, td, format, plan, sessions, sub, catalog, therapists] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evParent"),
    getTranslations("domains"),
    getFormatter(),
    getActivePlan(child.id),
    getRecentSessions(child.id),
    getSubscription(child.id),
    conversationCatalog(),
    therapistNamesFor([child]),
  ]);

  if (!plan) {
    return (
      <div className="pplan pa-screen-end">
        <div className="pa-subhead">
          <BackLink href="/app" label={tp("back.exercises")} />
          <h1 className="t-large pa-title">{tp("plan.title")}</h1>
        </div>
        <EmptyState
          icon="calendar"
          title={tp("plan.empty.title")}
          body={tp("plan.empty.body")}
          action={{ label: tp("plan.empty.action"), href: "/app" }}
          className="pplan-empty"
        />
      </div>
    );
  }

  const locked = !canPractise(sub);
  const week = buildWeekOverview(plan, sessions);
  const groups = planGroups(week.all);
  const rhythm = buildWeeklyRhythm(week.all);
  const todayIdx = appWeekdayIndex();
  const therapist = therapists.get(plan.therapist_id) ?? (child.therapist_id ? therapists.get(child.therapist_id) : undefined);
  const date = format.dateTime(new Date(plan.created_at), { day: "numeric", month: "long", year: "numeric" });
  const langAttr = catalog.list[0] && catalog.list[0].lang !== catalog.locale ? catalog.list[0].lang : undefined;

  const titleOf = (item: PlanItemWithExercise) => {
    const conv = conversationRef(item.exercises);
    return (conv && catalog.bySlug.get(conv.slug)?.title) || item.exercises.title;
  };
  const langOf = (item: PlanItemWithExercise) => (conversationRef(item.exercises) ? langAttr : undefined);

  return (
    <div className="pplan pa-screen-end">
      <div className="pa-subhead">
        <BackLink href="/app" label={tp("back.exercises")} />
        <h1 className="t-large pa-title">{plan.title}</h1>
        <p className="t-foot t-soft pplan-from">
          {therapist ? tp("plan.from", { value: therapist, date }) : tp("plan.fromNoTherapist", { date })}
        </p>
      </div>

      {plan.note && (
        <Note className="pplan-note" title={tp("plan.note")}>
          {plan.note}
        </Note>
      )}

      <SectionHeader id="pplan-week" title={tp("plan.week")} done={week.doneTotal} total={week.targetTotal} />
      {groups.map((g) => {
        const label = g.key.kind === "domain" ? td(g.key.domain) : t(`area.${g.key.area}.name`);
        const id = `pplan-${g.key.kind === "domain" ? g.key.domain : g.key.area}`;
        return (
          <section key={id} className="pplan-group" aria-labelledby={id}>
            <div className="pplan-group__head">
              <DayHeader id={id}>{label}</DayHeader>
              <span className="t-foot t-soft ds-num" aria-hidden="true">
                {t("common.nOfTotal", { n: g.done, total: g.target })}
              </span>
            </div>
            <Group list labelledBy={id}>
              {g.entries.map((e) => {
                const met = e.doneThisWeek >= e.target;
                return (
                  <Row
                    key={e.item.id}
                    href={locked ? "/app/checkout?from=home" : `/app/exercise/${e.item.id}`}
                    title={<span lang={langOf(e.item)}>{titleOf(e.item)}</span>}
                    meta={tp("plan.itemMeta", { n: e.target, count: e.doneThisWeek })}
                    wrap
                    trailing={met ? "check" : "chevron"}
                    trailingLabel={met ? tp("plan.targetMet") : undefined}
                  />
                );
              })}
            </Group>
          </section>
        );
      })}

      <Group className="pplan-rhythm">
        <Disclosure title={tp("plan.rhythm")} level={2} body="plain">
          <p className="t-callout t-soft pplan-rhythm__lead">{tp("plan.rhythmLead")}</p>
          <ul className="pplan-days">
            {rhythm.map((items, i) => (
              <li key={DAYS[i]} className="pplan-day" aria-current={i === todayIdx ? "date" : undefined}>
                <span className="pplan-day__name">
                  {tp(`plan.days.${DAYS[i]}`)}
                  {i === todayIdx && <Tag>{tp("plan.today")}</Tag>}
                </span>
                <span className="t-foot t-soft pplan-day__items">
                  {items.length === 0
                    ? tp("plan.free")
                    : items.map((it, j) => (
                        <span key={it.id} className="row__meta-item" lang={langOf(it)}>
                          {titleOf(it)}
                          {j < items.length - 1 && <span aria-hidden="true">{t("common.separator")}</span>}
                          {j < items.length - 1 && <span className="visually-hidden">, </span>}
                        </span>
                      ))}
                </span>
              </li>
            ))}
          </ul>
        </Disclosure>
      </Group>
    </div>
  );
}
