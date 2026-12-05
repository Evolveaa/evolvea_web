"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { Area } from "@/lib/conversation/types";
import { countForAge, type AreaStat } from "@/lib/home/data";
import { md } from "./rich";

interface Item {
  slug: string;
  title: string;
  area: Area;
  ageMin: number;
  ageMax: number;
}

const DOT: Record<Area, string> = {
  stories: "var(--c-stories)",
  logic: "var(--c-logic)",
  feelings: "var(--c-feelings)",
  sounds: "var(--c-sounds)",
  thinking: "var(--c-thinking)",
};

/**
 * The conversation map: five areas with the titles of every conversation, and an
 * age filter ("How old is your child?") that dims what does not fit and counts
 * what does. Counts and age ranges come from the catalog, not from the copy.
 */
export default function AreasGrid({
  catalog,
  areas,
  ages,
  lo,
  hi,
  art,
  lang,
}: {
  catalog: Item[];
  areas: AreaStat[];
  ages: number[];
  lo: number;
  hi: number;
  art: Partial<Record<Area, string>>;
  lang: string;
}) {
  const t = useTranslations("evHome");
  const sp = useSearchParams();
  const initial = Number(sp.get("filter"));
  const [age, setAge] = useState<number>(ages.includes(initial) ? initial : 0);
  const n = age ? countForAge(catalog, age) : catalog.length;

  const alt: Record<Area, string> = {
    stories: t("talks.altStories"),
    logic: t("talks.altLogic"),
    feelings: t("talks.altFeelings"),
    sounds: t("talks.altSounds"),
    thinking: t("talks.altThinking"),
  };
  const src: Record<Area, string> = {
    stories: art.stories ?? "",
    logic: art.logic ?? "",
    sounds: art.sounds ?? "",
    feelings: "/home/pocity.svg",
    thinking: `/home/premyslanie.${lang === "sk" ? "sk" : "en"}.svg`,
  };

  return (
    <>
      <div className="hm-ages-bar" data-r="2">
        <span className="hm-lbl" id="agef-l">
          {t("talks.ageQ")}
        </span>
        <div className="hm-seg" role="group" aria-labelledby="agef-l" id="agef">
          <button type="button" aria-pressed={age === 0} onClick={() => setAge(0)}>
            {t("talks.all")}
          </button>
          {ages.map((a) => (
            <button key={a} type="button" aria-pressed={age === a} onClick={() => setAge(a)}>
              {a}
            </button>
          ))}
        </div>
        <span className="hm-ages-res" aria-live="polite">
          {age
            ? md(t("talks.resAge", { age, n }))
            : md(t("talks.resAll", { n, lo, hi }))}
        </span>
      </div>
      <div className="hm-areas">
        {areas.map((a, i) => {
          const list = catalog.filter((c) => c.area === a.area);
          const fit = age ? countForAge(list, age) : list.length;
          return (
            <article
              key={a.area}
              className={`hm-ar${i < 2 ? " hm-big" : ""}${age && !fit ? " hm-off" : ""}`}
              data-area={a.area}
              data-r={i % 3}
            >
              <div className="hm-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src[a.area]} alt={alt[a.area]} loading="lazy" decoding="async" />
                <span className="hm-tag">
                  <i style={{ background: DOT[a.area] }} />
                  <span>{age ? t("talks.fit", { fit, total: a.total }) : t("common.convCount", { n: a.total })}</span> ·{" "}
                  {t("talks.ages", { lo: a.lo, hi: a.hi })}
                </span>
              </div>
              <div className="hm-txt">
                <h3>{t(`talks.${a.area}`)}</h3>
                <p>{t(`talks.${a.area}D`)}</p>
                <div className="hm-ex">
                  {list.map((c) => {
                    const ok = !age || (c.ageMin <= age && age <= c.ageMax);
                    return (
                      <span key={c.slug} lang={lang} title={c.title} className={age ? (ok ? "hm-hit" : "hm-dim") : undefined}>
                        {c.title.split(":")[0].trim()}
                      </span>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
