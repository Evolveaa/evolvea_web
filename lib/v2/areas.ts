import type { Area } from "@/lib/conversation/types";

/**
 * Design v2 area model (design/v2/SPEC.md §1.3, §1.3b). Pure data, isomorphic.
 *
 * Colour identity comes from the CSS class `.a-<key>` (styles/ds/v2.css), which binds
 * `--a-tint`, `--a-ink` and `--a-mark`. The 7 legacy therapist domains take the colour
 * family of the closest area but keep their own icon.
 */
export type AreaKey = Area;
export const AREA_KEYS: readonly AreaKey[] = ["stories", "logic", "feelings", "sounds", "thinking"];

export type DomainKey =
  | "articulation"
  | "phonemic_awareness"
  | "vocabulary"
  | "narrative"
  | "attention"
  | "working_memory"
  | "guided";
export const DOMAIN_KEYS: readonly DomainKey[] = [
  "articulation",
  "phonemic_awareness",
  "vocabulary",
  "narrative",
  "attention",
  "working_memory",
  "guided",
];

/** Icon names of lib/v2/art.ts (ICONS). */
export type AreaIcon = "book" | "shapes" | "heart" | "sounds" | "bulb";
export type DomainIcon = "lips" | "wave" | "letters" | "book" | "target" | "cards" | "route";

export interface AreaInfo {
  key: AreaKey;
  icon: AreaIcon;
  /** conversation numbers (cv-NN) in the area */
  ids: readonly number[];
}

export const AREAS_V2: readonly AreaInfo[] = [
  { key: "stories", icon: "book", ids: [1, 6, 7, 9, 16, 29, 32, 36, 39] },
  { key: "logic", icon: "shapes", ids: [2, 8, 13, 14, 15, 19, 24, 37] },
  { key: "feelings", icon: "heart", ids: [3, 10, 12, 17, 25, 34, 40] },
  { key: "sounds", icon: "sounds", ids: [4, 11, 18, 23, 31, 35] },
  { key: "thinking", icon: "bulb", ids: [5, 20, 21, 22, 26, 27, 28, 30, 33, 38] },
];

export const AREA_INFO: Record<AreaKey, AreaInfo> = Object.fromEntries(AREAS_V2.map((a) => [a.key, a])) as Record<
  AreaKey,
  AreaInfo
>;

export const DOMAIN_INFO: Record<DomainKey, { icon: DomainIcon; family: AreaKey }> = {
  articulation: { icon: "lips", family: "sounds" },
  phonemic_awareness: { icon: "wave", family: "sounds" },
  vocabulary: { icon: "letters", family: "sounds" },
  narrative: { icon: "book", family: "stories" },
  attention: { icon: "target", family: "logic" },
  working_memory: { icon: "cards", family: "logic" },
  guided: { icon: "route", family: "thinking" },
};

/** Either one of the 5 areas or one of the 7 legacy domains. */
export type AreaOrDomain = AreaKey | DomainKey;

export function isDomainKey(v: string): v is DomainKey {
  return Object.prototype.hasOwnProperty.call(DOMAIN_INFO, v);
}

/** Colour family (the `.a-<family>` class) and icon of an area or a domain. */
export function areaFamily(key: AreaOrDomain): AreaKey {
  return isDomainKey(key) ? DOMAIN_INFO[key].family : key;
}
export function areaIcon(key: AreaOrDomain): AreaIcon | DomainIcon {
  return isDomainKey(key) ? DOMAIN_INFO[key].icon : AREA_INFO[key].icon;
}

/** Area of conversation number n. */
export function areaOfConversation(n: number): AreaKey | undefined {
  return AREAS_V2.find((a) => a.ids.includes(n))?.key;
}

/** Conversations whose own illustration is the cover (SPEC §4, "Cover"). */
export const PICTURE_COVERS: readonly number[] = [6, 9, 13, 15, 18, 19];

/** `cv-07` / 7 → 7 */
export function conversationNumber(slugOrN: string | number): number {
  if (typeof slugOrN === "number") return slugOrN;
  const m = /(\d+)\s*$/.exec(slugOrN);
  return m ? Number(m[1]) : 0;
}

/** 7 → `cv-07` */
export const conversationSlug = (n: number): string => `cv-${String(n).padStart(2, "0")}`;
