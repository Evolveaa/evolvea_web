import type { Area, ConversationExercise, ConversationSummary, Tier } from "@/lib/conversation/types";
import { AREAS } from "@/lib/conversation/types";

/**
 * Pure helpers behind the parents' homepage "/" (design/home-b2c). Everything the
 * page says about the content — how many conversations exist, which ages they
 * cover, how many fit an N-year-old — is computed from the conversation catalog
 * (cv-NN ageMin/ageMax), never typed in. Isomorphic: used by the server loader
 * and by the unit tests.
 */

/** Order of the five areas on the page (the design shows two large cards first). */
export const HOME_AREAS: readonly Area[] = ["stories", "logic", "feelings", "sounds", "thinking"];

type AgeRange = Pick<ConversationSummary, "ageMin" | "ageMax">;

/** Youngest and oldest age any conversation covers (e.g. 6 and 12). */
export function ageSpan(catalog: readonly AgeRange[]): { lo: number; hi: number } {
  if (catalog.length === 0) return { lo: 0, hi: 0 };
  return {
    lo: Math.min(...catalog.map((c) => c.ageMin)),
    hi: Math.max(...catalog.map((c) => c.ageMax)),
  };
}

export interface AreaStat {
  area: Area;
  total: number;
  lo: number;
  hi: number;
}

/** Per-area conversation count and the age range that area covers. */
export function areaStats(catalog: readonly (AgeRange & { area: Area })[]): AreaStat[] {
  return HOME_AREAS.map((area) => {
    const list = catalog.filter((c) => c.area === area);
    const { lo, hi } = ageSpan(list);
    return { area, total: list.length, lo, hi };
  }).filter((s) => s.total > 0);
}

/** A conversation as its area card lists it: the short title (before any ":") and the full one. */
export interface AreaTalk {
  slug: string;
  title: string;
  full: string;
}

export interface AreaCard extends AreaStat {
  talks: AreaTalk[];
}

/** "Slovná hra: rýmy a slabiky" → "Slovná hra" (the chip shows the name, the subtitle stays in the tooltip). */
export function shortTitle(title: string): string {
  return title.split(":")[0].trim() || title.trim();
}

/** The five area cards: per-area stats plus every conversation of the area, in catalog order. */
export function areaCards(catalog: readonly (AgeRange & { area: Area; slug: string; title: string })[]): AreaCard[] {
  return areaStats(catalog).map((s) => ({
    ...s,
    talks: catalog
      .filter((c) => c.area === s.area)
      .map((c) => ({ slug: c.slug, title: shortTitle(c.title), full: c.title })),
  }));
}

/** The first `n` sentences of a text (sentence = ends in . ! ? or …). */
export function firstSentences(text: string, n: number): string {
  const parts = text.trim().split(/(?<=[.!?…])\s+/);
  return parts.slice(0, n).join(" ");
}

/** Drop the first `n` sentences (used to shorten an intro such as "Pozri sa na prvý obrázok."). */
export function skipSentences(text: string, n: number): string {
  const parts = text.trim().split(/(?<=[.!?…])\s+/);
  return parts.slice(n).join(" ");
}

/** The last sentence of a text ("Pozri sa na obrázok. Čo sem nepatrí?" → "Čo sem nepatrí?"). */
export function lastSentence(text: string): string {
  const parts = text.trim().split(/(?<=[.!?…])\s+/);
  return parts[parts.length - 1] ?? "";
}

/** How many sentences of the "Povedzte" line the live card shows (cut, never rewritten). */
export const SAY_SENTENCES = 2;

/** The `nth` (0 or 1) model answer of a tier — each question has exactly two per tier, in tier order. */
export function modelAnswer(
  ex: Pick<ConversationExercise, "questions">,
  q: number,
  tier: Tier,
  nth: 0 | 1,
) {
  const answers = ex.questions[q]?.answers ?? [];
  const mine = answers.filter((a) => a.tier === tier);
  return mine[nth] ?? mine[0] ?? null;
}

/** One exchange of the live card in the hero. */
export interface LiveExchange {
  title: string;
  time: string;
  ageMin: number;
  ageMax: number;
  q: string;
  a: string;
  tier: Tier;
  say: string;
}

export interface LivePick {
  q: number;
  tier: Tier;
  nth: 0 | 1;
  /** drop this many leading sentences from the question (the card is small) */
  skip?: number;
}

export function liveExchange(ex: ConversationExercise, pick: LivePick): LiveExchange | null {
  const question = ex.questions[pick.q];
  const answer = modelAnswer(ex, pick.q, pick.tier, pick.nth);
  if (!question || !answer) return null;
  const text = pick.skip ? skipSentences(question.text, pick.skip) : question.text;
  return {
    title: ex.title,
    time: ex.time,
    ageMin: ex.ageMin,
    ageMax: ex.ageMax,
    q: text || question.text,
    a: answer.quote,
    tier: pick.tier,
    say: firstSentences(answer.next, SAY_SENTENCES),
  };
}

/** The one real picture + exchange of the "Moment" section (the parent's line and the child's answer). */
export interface MomentScene {
  picture: { src: string; alt: string };
  /** the question's last sentence ("Čo z toho sem nepatrí?"), without the "look at the picture" intro */
  question: string;
  /** the first strong model answer */
  answer: string;
}

export function momentScene(ex: ConversationExercise, q: number): MomentScene | null {
  const question = ex.questions[q];
  const answer = modelAnswer(ex, q, "strong", 0);
  const picture = ex.pictures?.[0];
  if (!question || !answer || !picture) return null;
  return { picture, question: lastSentence(question.text), answer: answer.quote };
}

/** The four small app screens of "How an evening looks" (one real question of a story). */
export interface EveningScreens {
  /** the opening of the story the parent reads aloud */
  story: string;
  progress: { n: number; total: number };
  question: string;
  /** what the question develops, lower-case first letter ("príčinné uvažovanie…") */
  purpose: string;
  /** the child's answer on the "listen and tap" screen (a "partial" example) */
  answer: string;
  /** the first sentences of the line the parent says next */
  say: string;
  /** the question that follows (shown faintly under the "say" line), null after the last one */
  next: string | null;
}

const lowerFirst = (s: string) => s.charAt(0).toLocaleLowerCase() + s.slice(1);

export function eveningScreens(ex: ConversationExercise, q: number, nth: 0 | 1): EveningScreens | null {
  const question = ex.questions[q];
  const answer = modelAnswer(ex, q, "partial", nth);
  if (!question || !answer || !ex.stimulus) return null;
  const opening = ex.stimulus.split(/\n\s*\n/)[0] ?? ex.stimulus;
  return {
    story: firstSentences(opening, 3),
    progress: { n: q + 1, total: ex.questions.length },
    question: question.text,
    purpose: lowerFirst(question.purpose.trim()),
    answer: answer.quote,
    say: firstSentences(answer.next, SAY_SENTENCES),
    next: ex.questions[q + 1]?.text ?? null,
  };
}

/** Number of distinct areas present in the catalog (counted, not typed). */
export function areaCount(catalog: readonly { area: Area }[]): number {
  return AREAS.filter((a) => catalog.some((c) => c.area === a)).length;
}

/** Share URL a family gets after joining (`?od=<code>`). */
export const SHARE_ORIGIN = "https://www.evolvea.sk";
export function shareUrl(code: string): string {
  return `${SHARE_ORIGIN}/?od=${encodeURIComponent(code)}`;
}

/** The waiting-list counter appears only from this many families (a real number, never an estimate). */
export const WAITLIST_COUNT_THRESHOLD = 100;
export function showCount(count: number | null | undefined): count is number {
  return typeof count === "number" && Number.isFinite(count) && count >= WAITLIST_COUNT_THRESHOLD;
}

/**
 * The age on the "Profile · N y" chip of the live card: the youngest age that every
 * shown exchange suits (the oldest ageMin, which must not exceed the smallest ageMax).
 */
export function liveAge(exchanges: readonly { ageMin: number; ageMax: number }[]): number | null {
  if (exchanges.length === 0) return null;
  const age = Math.max(...exchanges.map((e) => e.ageMin));
  return exchanges.every((e) => e.ageMin <= age && age <= e.ageMax) ? age : null;
}
