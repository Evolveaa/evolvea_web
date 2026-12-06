import { getTranslations } from "next-intl/server";
import type { Area } from "@/lib/conversation/types";
import type { AreaCard } from "@/lib/home/data";

const DOT: Record<Area, string> = {
  stories: "var(--c-stories)",
  logic: "var(--c-logic)",
  feelings: "var(--c-feelings)",
  sounds: "var(--c-sounds)",
  thinking: "var(--c-thinking)",
};

const ALT: Record<Area, string> = {
  stories: "altStories",
  logic: "altLogic",
  feelings: "altFeelings",
  sounds: "altSounds",
  thinking: "altThinking",
};

/**
 * The five areas as cards: the whole illustration of the area, its name, a
 * one-line description, the age range it covers and every conversation title
 * as a quiet list (all equal, no filter). In the two large cards the list runs in two
 * columns filled top to bottom (--rows = half the titles, rounded up; the left column,
 * .hm-c1, draws each row's hairline across both). Two large cards on top and three below at desktop,
 * two columns on a tablet (the fifth card lies across both), one on a phone.
 * Titles, ages and order come from the catalog; only the descriptions are copy.
 */
export default async function AreaCards({ areas, art, lang }: { areas: AreaCard[]; art: Record<Area, string>; lang: string }) {
  const t = await getTranslations("evHome");
  return (
    <ul className="hm-acards">
      {areas.map((a, i) => (
        <li
          key={a.area}
          className={`hm-acard${i < 2 ? " hm-acard-l" : ""}`}
          data-area={a.area}
          data-r={i < 2 ? i : i - 2}
          style={{ ["--ac" as string]: DOT[a.area] }}
        >
          <div className="hm-acard-pic">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art[a.area]} alt={t(`talks.${ALT[a.area]}`)} loading="lazy" decoding="async" />
          </div>
          <div className="hm-acard-txt">
            <div className="hm-acard-head">
              <h3>
                <i aria-hidden="true" />
                {t(`talks.${a.area}`)}
              </h3>
              <span className="hm-acard-age">{t("talks.ages", { lo: a.lo, hi: a.hi })}</span>
            </div>
            <p>{t(`talks.${a.area}D`)}</p>
            <ul className="hm-acard-talks" lang={lang} style={{ ["--rows" as string]: Math.ceil(a.talks.length / 2) }}>
              {a.talks.map((c, k) => (
                <li
                  key={c.slug}
                  className={k < Math.ceil(a.talks.length / 2) ? "hm-c1" : undefined}
                  title={c.full !== c.title ? c.full : undefined}
                >
                  {c.title}
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ul>
  );
}
