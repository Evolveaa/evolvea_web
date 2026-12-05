import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { AreaCount, AreaMark, V2Icon, areaClass, type AreaOrDomain } from "@/components/v2";

export interface PlanRowItem {
  id: string;
  title: string;
  /** lang of the title when it differs from the UI (de → sk content) */
  lang?: string;
  href: string;
  /** "3× týždenne · tento týždeň 1×" */
  meta: string;
  /** the plan's weekly target is met: a check and the day of the last conversation, never a ratio */
  doneDay?: string;
  /** icon tile of the item (its area, or its legacy domain) */
  area: AreaOrDomain;
}

export interface PlanGroupView {
  id: string;
  area: AreaOrDomain;
  name: string;
  items: PlanRowItem[];
  /** open by default (the only group of the plan) */
  open?: boolean;
}

/**
 * One area (or legacy domain) of the plan: an area tile + name + count, collapsed to its title row; opened it lists
 * the plan items as links. Items show "n× týždenne" and, once met, a check with the day. No "x z y".
 */
export function PlanGroup({ group }: { group: PlanGroupView }) {
  const t = useTranslations("evParent.plan");
  const tv = useTranslations("evV2.plan");
  return (
    <details className={["v2-card", "v2p-group", areaClass(group.area)].join(" ")} open={group.open}>
      <summary>
        <AreaMark area={group.area} />
        <span className="v2-d-s v2p-group__name">{group.name}</span>
        <AreaCount area={group.area}>
          <span aria-hidden="true">{group.items.length}</span>
          <span className="visually-hidden">{tv("items", { n: group.items.length })}</span>
        </AreaCount>
        <V2Icon name="chevD" size="s" />
      </summary>
      <ul className="v2p-items">
        {group.items.map((it) => (
          <li key={it.id} className={areaClass(it.area)}>
            <Link href={it.href} className="v2p-item">
              <AreaMark area={it.area} size="s" />
              <span className="v2p-item__txt">
                <b className="v2-card-title" lang={it.lang}>
                  {it.title}
                </b>
                <span className="v2-cap">{it.meta}</span>
              </span>
              {it.doneDay ? (
                <span className="v2p-item__done v2-cap">
                  <V2Icon name="check" size="xs" />
                  {it.doneDay}
                  <span className="visually-hidden">, {t("targetMet")}</span>
                </span>
              ) : (
                <V2Icon name="chevR" size="s" />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

export interface RhythmDay {
  key: string;
  name: string;
  today: boolean;
  titles: { id: string; title: string; lang?: string }[];
}

/** "Odporúčaný týždenný rytmus": a closed card; opened, one row per weekday with that day's items. */
export function PlanRhythm({ days }: { days: RhythmDay[] }) {
  const t = useTranslations("evParent.plan");
  return (
    <section className="v2-card v2p-rhythm">
      <details className="v2p-fold">
        <summary>
          <span className="v2-card-title">{t("rhythm")}</span>
          <V2Icon name="chevD" size="s" />
        </summary>
        <p className="v2-small v2p-lead">{t("rhythmLead")}</p>
        <ul className="v2p-days">
          {days.map((d) => (
            <li key={d.key} aria-current={d.today ? "date" : undefined} className={d.today ? "is-today" : undefined}>
              <span className="v2p-days__name">
                {d.name}
                {d.today && <span className="v2-tag v2p-today">{t("today")}</span>}
              </span>
              <span className="v2-cap">
                {d.titles.length === 0
                  ? t("free")
                  : d.titles.map((x, i) => (
                      <span key={x.id} lang={x.lang}>
                        {x.title}
                        {i < d.titles.length - 1 && <span aria-hidden="true"> · </span>}
                        {i < d.titles.length - 1 && <span className="visually-hidden">, </span>}
                      </span>
                    ))}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

/** The week card: the strip is the picture, so the card only carries the title and the date range. */
export function PlanWeekCard({ title, range, children }: { title: string; range: string; children: ReactNode }) {
  return (
    <section className="v2-card v2p-week" aria-label={title}>
      <div className="v2-card-h">
        <h2 className="v2-card-title">{title}</h2>
        <span className="v2-cap">{range}</span>
      </div>
      {children}
    </section>
  );
}
