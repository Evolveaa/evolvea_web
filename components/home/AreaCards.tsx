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
 * The areas as compact tiles: a crop of the area's illustration, its name, one
 * short line and the age range it covers. No counts and no list of titles: the
 * catalog grows, the tiles stay the same. Five in a row at desktop (the whole
 * section fits one screen), two columns of rows on a tablet, one column of rows
 * with a small picture on a phone. Ages and order come from the catalog (thinking, the core, goes first); only the
 * descriptions are copy.
 */
export default async function AreaCards({ areas, art }: { areas: AreaCard[]; art: Record<Area, string> }) {
  const t = await getTranslations("evHome");
  return (
    <ul className="hm-acards">
      {[...areas].sort((a, b) => Number(b.area === "thinking") - Number(a.area === "thinking")).map((a, i) => (
        <li key={a.area} className="hm-acard" data-area={a.area} data-r={i} style={{ ["--ac" as string]: DOT[a.area] }}>
          <div className="hm-acard-pic">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art[a.area]} alt={t(`talks.${ALT[a.area]}`)} loading="lazy" decoding="async" />
          </div>
          <div className="hm-acard-txt">
            <h3>
              <i aria-hidden="true" />
              {t(`talks.${a.area}`)}
            </h3>
            <p>{t(`talks.${a.area}D`)}</p>
            <span className="hm-acard-age">{t("talks.ages", { lo: a.lo, hi: a.hi })}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
