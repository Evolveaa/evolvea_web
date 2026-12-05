import type { Area, ConversationExercise, ConversationSummary, Tier } from "@/lib/conversation/types";
import { AREAS, TIERS } from "@/lib/conversation/types";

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

/** Whole ages the age filter offers: every integer from the youngest to the oldest covered age. */
export function filterAges(catalog: readonly AgeRange[]): number[] {
  const { lo, hi } = ageSpan(catalog);
  return Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
}

/** How many conversations suit a child of this age (ageMin ≤ age ≤ ageMax). */
export function countForAge(catalog: readonly AgeRange[], age: number): number {
  return catalog.filter((c) => c.ageMin <= age && age <= c.ageMax).length;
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

/** "Určenie príčiny…" → "určenie príčiny…" (the purpose reads after "Rozvíja:"). */
export function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLocaleLowerCase() + text.slice(1) : text;
}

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
    say: answer.next,
  };
}

/** The tier answers of the interactive card (one question, three levels). */
export interface TryTiers {
  title: string;
  area: Area;
  ageMin: number;
  ageMax: number;
  question: string;
  progress: { n: number; total: number };
  picture: { src: string; alt: string } | null;
  tiers: Record<Tier, { a: string; say: string }>;
}

export function tryCard(ex: ConversationExercise, q: number, nth: Record<Tier, 0 | 1>): TryTiers | null {
  const question = ex.questions[q];
  if (!question) return null;
  const tiers = {} as TryTiers["tiers"];
  for (const t of TIERS) {
    const m = modelAnswer(ex, q, t, nth[t]);
    if (!m) return null;
    tiers[t] = { a: m.quote, say: m.next };
  }
  return {
    title: ex.title,
    area: ex.area,
    ageMin: ex.ageMin,
    ageMax: ex.ageMax,
    question: question.text,
    progress: { n: q + 1, total: ex.questions.length },
    picture: ex.pictures?.[0] ?? null,
    tiers,
  };
}

/** The four mini screens of "How an evening looks" (all from one exercise, one question). */
export interface EveningScreens {
  stimulus: string;
  progress: { n: number; total: number };
  question: string;
  purpose: string;
  qtype: string;
  childAnswer: string;
  sayNext: string;
}

export function eveningScreens(ex: ConversationExercise, q: number, nth: 0 | 1): EveningScreens | null {
  const question = ex.questions[q];
  const answer = modelAnswer(ex, q, "partial", nth);
  if (!question || !answer) return null;
  // the story opens with its first paragraph; "…" replaces the closing full stop of the cut-off hint
  const stimulus = ex.stimulus.split(/\n\s*\n/)[0] ?? ex.stimulus;
  const say = firstSentences(answer.next, 3).replace(/[.!?]$/, "…");
  return {
    stimulus,
    progress: { n: q + 1, total: ex.questions.length },
    question: question.text,
    purpose: lowerFirst(question.purpose),
    qtype: question.type,
    childAnswer: answer.quote,
    sayNext: say,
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
