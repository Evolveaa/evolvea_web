"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { OptionList, Sheet } from "@/components/ds";
import { AreaMark, ExerciseCard, V2Icon, useAreaName } from "@/components/v2";
import { AGES, type AgeFilter } from "@/lib/conversation/age";
import type { AreaKey } from "@/lib/v2/areas";
import { AGE_COOKIE_MAX_AGE, ageCookieName } from "./ageCookie";

export interface CatalogItem {
  slug: string;
  n: number;
  area: AreaKey;
  title: string;
  href: string;
  /** short format label ("Príbeh") */
  format: string;
  /** "10–15 min" */
  time: string;
  /** the conversation's own pictures (cv 6, 9, 13, 15, 18, 19 show the first one as cover) */
  pictures: string[];
  lang?: string;
  /** the family did it already: its last day, "28. 11." (undefined = not done yet) */
  doneAt?: string;
}

function Chapter({ area, items }: { area: AreaKey; items: CatalogItem[] }) {
  const name = useAreaName(area);
  const t = useTranslations("ev");
  const id = `home-area-${area}`;
  return (
    <section className={`v2h-chapter a-${area}`} aria-labelledby={id}>
      <div className="v2h-chapter__head">
        <AreaMark area={area} size="s" />
        <h3 id={id} className="v2-d-s">
          {name}
        </h3>
      </div>
      <div className="v2h-shelf" role="list">
        {items.map((it) => (
          <div key={it.slug} role="listitem" className="v2h-cell" lang={it.lang}>
            <ExerciseCard
              href={it.href}
              title={it.title}
              n={it.n}
              area={area}
              pictures={it.pictures}
              done={it.doneAt !== undefined}
              meta={
                it.doneAt !== undefined ? (
                  <span>{t("exercise.doneOn", { date: it.doneAt })}</span>
                ) : (
                  <>
                    <span>{it.format}</span>
                    <i className="v2-dotsep" />
                    <span>{it.time}</span>
                  </>
                )
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * "Rozhovory" (SPEC §4 "Area chapter"): Fraunces title + the age chip, the area filter chips and the
 * 20 conversations as ExerciseCard grids by area. The age chip opens a sheet; the choice is remembered per child
 * (cookie) and goes to `?age=`. The area chips only narrow what is shown here (no tried marks anywhere).
 */
export function CatalogSection({
  childId,
  items,
  areas,
  filter,
  hiddenByAge,
}: {
  childId: string;
  items: CatalogItem[];
  areas: readonly AreaKey[];
  filter: AgeFilter;
  /** how many conversations the age filter hides */
  hiddenByAge: number;
}) {
  const t = useTranslations("ev");
  const tv = useTranslations("evV2.home");
  const ta = useTranslations("evV2.areas");
  const router = useRouter();
  const pathname = usePathname() ?? "/app";
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<AreaKey | "all">("all");
  const [pending, startTransition] = useTransition();

  const ageLabel = filter === "all" ? tv("ageAll") : tv("ageChip", { n: filter });
  const options = [
    ...AGES.map((a) => ({ value: String(a), label: t("home.filter.age.option", { n: a }) })),
    { value: "all", label: t("home.filter.all") },
  ];
  const remember = (v: string) => {
    document.cookie = `${ageCookieName(childId)}=${v}; path=/; max-age=${AGE_COOKIE_MAX_AGE}; samesite=lax`;
  };
  const choose = (v: string) => {
    setOpen(false);
    remember(v);
    startTransition(() => router.replace(`${pathname}?age=${v}`, { scroll: false }));
  };
  const shownAreas = areas.filter((a) => items.some((i) => i.area === a));
  const selected = area !== "all" && shownAreas.includes(area) ? area : "all";

  return (
    <section className="v2-sec v2h-catalog" aria-labelledby="home-convs">
      <div className="v2-sec-h">
        <div>
          <h2 id="home-convs" className="v2-d-m">
            {tv("catalogTitle")}
          </h2>
        </div>
        <button
          type="button"
          className="v2-chip v2h-chip"
          aria-haspopup="dialog"
          aria-label={tv("ageChipLabel", { value: ageLabel })}
          aria-busy={pending || undefined}
          onClick={() => setOpen(true)}
        >
          <V2Icon name="child" />
          {ageLabel}
          <V2Icon name="chevD" />
        </button>
      </div>

      {items.length > 0 && (
        <div className="v2h-filters" role="group" aria-label={tv("areaFilter")}>
          <button type="button" className="v2-chip v2h-chip" aria-pressed={selected === "all"} onClick={() => setArea("all")}>
            {tv("allChip")}
          </button>
          {shownAreas.map((a) => (
            <button
              key={a}
              type="button"
              className={`v2-chip v2-chip--area v2h-chip a-${a}`}
              aria-pressed={selected === a}
              onClick={() => setArea(selected === a ? "all" : a)}
            >
              <i className="v2-chip__dot" />
              {ta(a)}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <p className="v2-body v2h-none">{tv("emptyFilter")}</p>
      ) : (
        shownAreas
          .filter((a) => selected === "all" || selected === a)
          .map((a) => <Chapter key={a} area={a} items={items.filter((i) => i.area === a)} />)
      )}

      {filter !== "all" && hiddenByAge > 0 && (
        <p className="v2-cap v2h-note">
          {t("home.filter.note")}{" "}
          <Link className="v2-link v2h-note__link" href={`${pathname}?age=all`} onClick={() => remember("all")}>
            {t("home.filter.showAll")}
          </Link>
        </p>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title={tv("ageSheet")}>
        <OptionList label={tv("ageSheet")} value={String(filter)} options={options} onChange={choose} />
      </Sheet>
    </section>
  );
}
