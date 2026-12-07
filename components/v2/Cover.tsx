import Link from "next/link";
import type { ReactNode } from "react";
import { areaIcon, areaOfConversation, isDomainKey, type AreaKey, type AreaOrDomain } from "@/lib/v2/areas";
import type { V2IconName } from "@/lib/v2/art";
import { areaClass } from "./Area";
import { ArtSvg, coverMark } from "./Art";
import { V2Icon } from "./V2Icon";

/** A conversation picture: its public path (`/illustrations/cv/ex15-1.svg`) or `{ src, alt }`. */
export type CoverPicture = string | { src: string; alt?: string };
const srcOf = (p: CoverPicture) => (typeof p === "string" ? p : p.src);
const altOf = (p: CoverPicture) => (typeof p === "string" ? "" : (p.alt ?? ""));

/**
 * Tilted print stack (SPEC §4): up to 3 of the exercise's own pictures on white 6 px mats, rotations
 * −6° / +5° / −1.5°. Static. Only for conversations that have pictures.
 */
export function PrintStack({ pictures, className }: { pictures: readonly CoverPicture[]; className?: string }) {
  const [a, b, c] = pictures;
  if (!a) return null;
  /* eslint-disable @next/next/no-img-element -- static SVG illustrations from /public */
  return (
    <div className={["v2-prints", !b && "v2-prints--1", className].filter(Boolean).join(" ")}>
      {c && <img className="v2-prints__p3" src={srcOf(c)} alt={altOf(c)} />}
      {b && <img className="v2-prints__p2" src={srcOf(b)} alt={altOf(b)} />}
      <img className="v2-prints__p1" src={srcOf(a)} alt={altOf(a)} />
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}

/**
 * The tinted frame around a print stack (home hero, detail cover): area tint, dot field fading from the
 * corner, the stack, and an optional pill ("6 obrázkov") in the top-right corner.
 */
export function PrintFrame({ pictures, area, pill, className }: { pictures: readonly CoverPicture[]; area: AreaKey; pill?: ReactNode; className?: string }) {
  return (
    <div className={["v2-printframe", areaClass(area), className].filter(Boolean).join(" ")}>
      <PrintStack pictures={pictures} />
      {pill != null && <span className="v2-pill">{pill}</span>}
    </div>
  );
}

export type CoverMode = "auto" | "pic" | "gen" | "stack";

export interface CoverProps {
  /** conversation number 1–20 (`cv-07` → 7): only names the area when `area` is omitted */
  n: number;
  /** defaults to the conversation's area (a therapist's legacy domain keeps its own icon) */
  area?: AreaOrDomain;
  /** the conversation's own pictures: used only by the explicit `pic` / `stack` modes */
  pictures?: readonly CoverPicture[];
  /**
   * auto / gen (default): THE cover of every conversation, one plain area-tint tile with a single centred area icon
   * (no dots, no inset frame, no sphere), until every conversation has its own scene in one flat style; scenes and
   * tones of different families are never mixed in a row. `pic` (one picture edge to edge) and `stack` are kept for
   * explicit uses only.
   */
  mode?: CoverMode;
  /** 1:1 instead of 4:3 (small list thumbnails) */
  square?: boolean;
  className?: string;
}

/**
 * Per-conversation cover (SPEC §4 "Cover"): always the area tint with ONE icon in the area ink, edge to edge with the
 * radius of the card. Marks are `aria-hidden`; the card title is the name.
 */
export function Cover({ n, area, pictures, mode = "auto", square, className }: CoverProps) {
  const a = area ?? areaOfConversation(n) ?? "stories";
  const first = pictures?.[0];
  const cls = ["v2-cover", square && "v2-cover--square", areaClass(a), className];

  if (mode === "stack" && pictures && pictures.length > 0) {
    return (
      <div className={[...cls, "v2-cover--stack"].filter(Boolean).join(" ")}>
        <PrintStack pictures={pictures} />
      </div>
    );
  }
  if (mode === "pic" && first) {
    /* eslint-disable @next/next/no-img-element -- static SVG illustrations from /public */
    return (
      <div className={[...cls, "v2-cover--pic"].filter(Boolean).join(" ")}>
        <img src={srcOf(first)} alt={altOf(first)} />
      </div>
    );
    /* eslint-enable @next/next/no-img-element */
  }
  // one monoline pictogram per conversation in the area ink (falls back to the area icon for a legacy domain / unknown n)
  const mark = isDomainKey(a) ? undefined : coverMark(n);
  return (
    <div className={[...cls, "v2-cover--plain"].filter(Boolean).join(" ")}>
      {mark ? (
        <ArtSvg art={mark} className="v2-cover__icon v2-cover__mark" />
      ) : (
        <V2Icon name={areaIcon(a) as V2IconName} size="xl" className="v2-cover__icon" />
      )}
    </div>
  );
}

export interface ExerciseCardProps extends Omit<CoverProps, "className" | "square" | "pictures" | "mode"> {
  href: string;
  title: string;
  /** the line directly under the title: "Príbeh · 10–15 min", or the done line */
  meta: ReactNode;
  className?: string;
  /** the family already did it: a solid check badge in the cover corner (one colour in every area), the card keeps its full colour */
  done?: boolean;
  /** accessible name of the badge ("Hotové") */
  doneLabel?: string;
}

/**
 * Catalogue card (SPEC §4 `.xcard`). Phone: a calm full-width row (72 px cover, title clamped to 2 lines, the meta
 * line directly under it). Desktop: a card in a grid (cover 4:3, title up to 3 lines, meta under it). `done` = the
 * same card in full colour plus one solid check badge on the cover; still a link (it can be done again).
 */
export function ExerciseCard({ href, title, meta, className, done, doneLabel, ...cover }: ExerciseCardProps) {
  const a = cover.area ?? areaOfConversation(cover.n) ?? "stories";
  return (
    <Link href={href} className={["v2-xcard", done && "v2-xcard--done", areaClass(a), className].filter(Boolean).join(" ")}>
      <div className="v2-xcard__cover">
        <Cover {...cover} area={a} />
        {done && (
          <span className="v2-xcard__badge" aria-hidden="true">
            <V2Icon name="check" size="s" />
          </span>
        )}
      </div>
      <div className="v2-xcard__body">
        <div className="v2-card-title v2-xcard__title">{title}</div>
        <div className="v2-xcard__meta">{meta}</div>
      </div>
    </Link>
  );
}
