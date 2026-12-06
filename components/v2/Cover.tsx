import Link from "next/link";
import type { ReactNode } from "react";
import { sliverStyle } from "@/lib/v2/art";
import { areaOfConversation, PICTURE_COVERS, type AreaKey } from "@/lib/v2/areas";
import { coverMark } from "./Art";
import { areaClass } from "./Area";
import { SphereRef } from "./Sphere";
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
  /** conversation number 1–20 (`cv-07` → 7): picks the cover mark and the sphere sliver */
  n: number;
  /** defaults to the conversation's area */
  area?: AreaKey;
  /** the conversation's own pictures (first = the cover picture) */
  pictures?: readonly CoverPicture[];
  /**
   * auto (default): the conversations that have their own picture as cover (cv 6, 9, 13, 15, 18, 19) show it inset
   * on the area tint; all others get the generated monoline cover. `stack` forces a print stack on the tint.
   */
  mode?: CoverMode;
  /** 1:1 instead of 4:3 (small list thumbnails) */
  square?: boolean;
  className?: string;
}

/**
 * Per-conversation cover (SPEC §4 "Cover", ASSETS §3): always the area tint.
 * - pic: the conversation's own illustration, inset 9 px, r10, 1 px ink ring at 10 %;
 * - gen: dot field + a sphere sliver in the area mark (position from n % 5) + the conversation's monoline
 *   cover mark (46 % width, one fill touch). Marks are `aria-hidden`; the card title is the name.
 * Needs a `V2Screen` ancestor (shared sphere sprite). Dark mode dims pictures, no extra files.
 */
export function Cover({ n, area, pictures, mode = "auto", square, className }: CoverProps) {
  const a = area ?? areaOfConversation(n) ?? "stories";
  const first = pictures?.[0];
  const effective: CoverMode = mode === "auto" ? (first && PICTURE_COVERS.includes(n) ? "pic" : "gen") : mode;
  const cls = ["v2-cover", square && "v2-cover--square", areaClass(a), className];

  if (effective === "stack" && pictures && pictures.length > 0) {
    return (
      <div className={[...cls, "v2-cover--stack"].filter(Boolean).join(" ")}>
        <span className="v2-cover__dots" />
        <PrintStack pictures={pictures} />
      </div>
    );
  }
  if (effective === "pic" && first) {
    /* eslint-disable @next/next/no-img-element -- static SVG illustrations from /public */
    return (
      <div className={[...cls, "v2-cover--pic"].filter(Boolean).join(" ")}>
        <img src={srcOf(first)} alt={altOf(first)} />
      </div>
    );
    /* eslint-enable @next/next/no-img-element */
  }
  const mark = coverMark(n);
  return (
    <div className={[...cls, "v2-cover--gen"].filter(Boolean).join(" ")}>
      <span className="v2-cover__dots" />
      <SphereRef symbol="s" className="v2-cover__arc" style={parseSliver(sliverStyle(n))} />
      {mark && (
        <svg
          className="v2-cover__mark"
          viewBox={mark.vb}
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: mark.inner }}
        />
      )}
    </div>
  );
}

/** "right:-26%;bottom:-48%;width:92%" → style object */
function parseSliver(s: string) {
  const out: Record<string, string> = {};
  for (const part of s.split(";")) {
    const [k, v] = part.split(":");
    if (k && v) out[k.trim()] = v.trim();
  }
  return out;
}

export interface ExerciseCardProps extends Omit<CoverProps, "className" | "square"> {
  href: string;
  title: string;
  /** one line: "Príbeh · 10–15 min" (compose it from messages) */
  meta: ReactNode;
  className?: string;
  /** the family already did it: a filled check badge on the cover and a calmer card (the meta line says when) */
  done?: boolean;
}

/**
 * Catalogue card (SPEC §4 `.xcard`): card r20, 8 px padding, cover 4:3, title clamped to 2 lines with its rows
 * reserved (all cards in a row share a height), meta line. `done` = a filled check badge on the cover, a quieter
 * cover and no shadow (still a link: it can be done again). Pressed = scale .98.
 */
export function ExerciseCard({ href, title, meta, className, done, ...cover }: ExerciseCardProps) {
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
