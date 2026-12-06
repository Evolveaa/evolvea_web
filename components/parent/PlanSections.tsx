import Link from "next/link";
import { useTranslations } from "next-intl";
import { AreaMark, V2Icon, areaClass, type AreaKey, type AreaOrDomain } from "@/components/v2";

export interface PlanRowItem {
  id: string;
  title: string;
  /** lang of the title when it differs from the UI (de → sk content) */
  lang?: string;
  href: string;
  /** icon tile of the item (its area, or its legacy domain) */
  area: AreaOrDomain;
  /** the duration: "10–15 min", "asi 5 min" */
  minutes: string;
  /** "Hotové · 2. júla" once done (a plan item is done once); the row stays a link to redo it */
  doneLabel?: string;
}

export interface PlanSectionView {
  id: string;
  /** null = the one flat list of a short plan (no heading) */
  area: AreaKey | null;
  name?: string;
  items: PlanRowItem[];
}

function PlanRow({ it }: { it: PlanRowItem }) {
  const done = !!it.doneLabel;
  return (
    <li className={areaClass(it.area)}>
      <Link href={it.href} className={["v2p-item", done && "v2p-item--done"].filter(Boolean).join(" ")}>
        <AreaMark area={it.area} size="s" />
        <span className="v2p-item__txt">
          <b className="v2-card-title" lang={it.lang}>
            {it.title}
          </b>
          <span className="v2-cap">{it.doneLabel ?? it.minutes}</span>
        </span>
        {done ? <V2Icon name="check" size="s" className="v2p-item__check" /> : <V2Icon name="chevR" size="s" />}
      </Link>
    </li>
  );
}

/**
 * The plan items in the therapist's order: one flat card for a short plan, one card per area (always open) for a
 * long one. Not done: the duration and a chevron; done: "Hotové · 2. júla" and a check, muted. No counts, no quotas.
 */
export function PlanSection({ section }: { section: PlanSectionView }) {
  const tv = useTranslations("evV2.plan");
  const list = (
    <ul className="v2p-items">
      {section.items.map((it) => (
        <PlanRow key={it.id} it={it} />
      ))}
    </ul>
  );
  if (!section.area) return <section className="v2-card v2p-group v2p-group--flat">{list}</section>;
  const headId = `plan-${section.id}`;
  return (
    <section className={["v2-card", "v2p-group", areaClass(section.area)].join(" ")} aria-labelledby={headId}>
      <h2 className="v2p-group__head">
        <AreaMark area={section.area} />
        <span id={headId} className="v2-d-s v2p-group__name">
          {section.name}
          <span className="visually-hidden">, {tv("items", { n: section.items.length })}</span>
        </span>
      </h2>
      {list}
    </section>
  );
}
