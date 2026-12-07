import {
  AREAS,
  CONTENT_LANGS,
  QTYPES,
  TIERS,
  isConversationSlug,
  type Area,
  type ContentLang,
  type ConversationAnswerRecord,
  type ConversationContent,
  type ConversationCounts,
  type ConversationDetail,
  type ConversationExercise,
  type ConversationQuestion,
  type ModelAnswer,
  type QType,
  type Tier,
} from "./types";
import { toConversationContent } from "./descriptor";

/**
 * Pure, isomorphic session helpers for conversation exercises (REDESIGN §2.4, §2.6).
 * Used by the server action, the player, Pokrok and the therapist views.
 */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const isTier = (v: unknown): v is Tier => (TIERS as readonly unknown[]).includes(v);

/** Tier counts of an answer list; `null` entries count as `skipped`. */
export function countTiers(answers: readonly (Tier | null | undefined)[]): ConversationCounts {
  const c: ConversationCounts = { strong: 0, partial: 0, needs: 0, skipped: 0 };
  for (const a of answers) {
    if (a && isTier(a)) c[a] += 1;
    else c.skipped += 1;
  }
  return c;
}

/** The (two) model answers of one tier, in content order. */
export function examplesOf(q: ConversationQuestion, tier: Tier): ModelAnswer[] {
  return q.answers.filter((a) => a.tier === tier);
}

/**
 * The quote shown for a saved answer in the history sheet: the saved quote, else the example the parent picked
 * (`ex`) of that tier, else null (a skipped answer, or an older record with no saved pick: never an invented sentence).
 */
export function savedQuote(
  q: ConversationQuestion | undefined,
  a: { tier: Tier | null; quote?: string | null; ex?: number | null },
): string | null {
  if (!a.tier) return null;
  if (a.quote) return a.quote;
  return q && a.ex != null ? (examplesOf(q, a.tier)[a.ex]?.quote ?? null) : null;
}

/** "otázka n z N" of a draft: the step (0 intro, 1 story, 2… questions) as a question number, never outside 1…N. */
export function draftQuestionNumber(step: number, total: number): number {
  return Math.min(Math.max(step - 1, 1), total);
}

/** Example index picked by the parent ("Ktorej odpovedi sa podobala?"). */
export type ExampleIndex = 0 | 1;
export type ExamplePicks = Partial<Record<number, ExampleIndex>>;

/** A model answer of a question with the (tier, index within the tier) it is stored as. */
export interface PickableAnswer {
  answer: ModelAnswer;
  tier: Tier;
  example: ExampleIndex;
}

/**
 * All model answers of a question in CONTENT order (the order of the artifact), each with the pair the saved
 * session uses: its tier and its index within that tier (0 / 1). The saved format stays `answers[i] = tier`
 * plus `examples[i] = index`, so Pokrok, therapist reports and old drafts keep working.
 */
export function pickableAnswers(q: ConversationQuestion): PickableAnswer[] {
  const seen: Record<Tier, number> = { strong: 0, partial: 0, needs: 0 };
  return q.answers.map((answer) => {
    const n = seen[answer.tier]++;
    return { answer, tier: answer.tier, example: n >= 1 ? 1 : 0 };
  });
}

/**
 * Builds the `detail.conversation` snapshot from the server-loaded bundle, so a
 * client can never inject question text. `answers` must have one entry per
 * question (null = skipped). `examples` holds only the examples the parent
 * actively picked; a pick for a skipped question or an index without a model
 * answer is ignored.
 */
export function buildConversationDetail(
  ex: ConversationExercise,
  answers: readonly (Tier | null)[],
  examples: ExamplePicks = {},
): ConversationDetail {
  if (answers.length !== ex.questions.length)
    throw new Error(`expected ${ex.questions.length} answers, got ${answers.length}`);
  const records = ex.questions.map((q, i): ConversationAnswerRecord => {
    const tier = answers[i] ?? null;
    if (tier !== null && !isTier(tier)) throw new Error(`answers[${i}] is not a tier`);
    const rec: ConversationAnswerRecord = { i, type: q.type, q: q.text, tier };
    const pick = examples[i];
    if (tier && (pick === 0 || pick === 1)) {
      const model = examplesOf(q, tier)[pick];
      if (model) {
        rec.ex = pick;
        rec.quote = model.quote;
      }
    }
    return rec;
  });
  return {
    v: 1,
    slug: ex.slug,
    lang: ex.lang,
    area: ex.area,
    counts: countTiers(records.map((r) => r.tier)),
    answers: records,
  };
}

function parseAnswerRecord(raw: unknown, index: number): ConversationAnswerRecord | null {
  if (!isRecord(raw)) return null;
  const { i, type, q, tier, ex, quote } = raw;
  if (i !== index) return null;
  if (!(QTYPES as readonly unknown[]).includes(type)) return null;
  if (typeof q !== "string") return null;
  if (tier !== null && !isTier(tier)) return null;
  const rec: ConversationAnswerRecord = { i: index, type: type as QType, q, tier: tier as Tier | null };
  if ((ex === 0 || ex === 1) && typeof quote === "string" && tier !== null) {
    rec.ex = ex;
    rec.quote = quote;
  }
  return rec;
}

/**
 * Reads a conversation snapshot from a session's `detail` jsonb.
 * Accepts the session `detail` (`{ conversation: … }`) or the inner object;
 * returns null for legacy sessions and anything malformed.
 */
export function parseConversationDetail(json: unknown): ConversationDetail | null {
  if (!isRecord(json)) return null;
  const d = isRecord(json.conversation) ? json.conversation : json;
  if (d.v !== 1) return null;
  if (!isConversationSlug(d.slug)) return null;
  if (!(CONTENT_LANGS as readonly unknown[]).includes(d.lang)) return null;
  if (!(AREAS as readonly unknown[]).includes(d.area)) return null;
  if (!Array.isArray(d.answers) || d.answers.length === 0 || d.answers.length > 50) return null;
  const answers: ConversationAnswerRecord[] = [];
  for (let i = 0; i < d.answers.length; i++) {
    const rec = parseAnswerRecord(d.answers[i], i);
    if (!rec) return null;
    answers.push(rec);
  }
  return {
    v: 1,
    slug: d.slug as string,
    lang: d.lang as ContentLang,
    area: d.area as Area,
    // counts are derived data: always recomputed from the answers, so they can never disagree
    counts: countTiers(answers.map((a) => a.tier)),
    answers,
  };
}

/** Is this `exercises.content` a conversation descriptor? */
export function isConversationContent(json: unknown): json is ConversationContent {
  return toConversationContent(json) !== null;
}

/** Is this session `detail` a conversation snapshot? (cheap check, no full parse) */
export function hasConversationDetail(json: unknown): boolean {
  return isRecord(json) && isRecord(json.conversation);
}
