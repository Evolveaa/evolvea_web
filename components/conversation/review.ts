import { TIERS, type Tier } from "@/lib/conversation/types";

/**
 * Review helpers of the conversation player (screenshots, QA), read from the URL
 * by the player pages and honoured only in the therapist preview or outside
 * production (REDESIGN §3.1):
 *
 *   ?step=N        player step (0 intro, 1 stimulus, 2… questions, last = wrap-up)
 *   &tier=strong|partial|needs   answer the question of that step
 *   &ex=1          the parent picked the second example
 *   &sheet=1       open the all-answers sheet
 *   &dialog=exit   open the exit dialog
 *   &answers=spn-… one letter per question (strong / partial / needs / skipped)
 *
 * Without `step` there is no review: the player resumes or starts normally.
 */
export interface ReviewQuery {
  step: number;
  tier: Tier | null;
  example: 0 | 1;
  sheet: boolean;
  exitDialog: boolean;
  answers: (Tier | null)[];
}

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseReviewQuery(sp: SearchParams): ReviewQuery | null {
  const step = one(sp.step);
  if (step === undefined || !/^\d{1,2}$/.test(step)) return null;
  const tier = one(sp.tier);
  const letters = (one(sp.answers) ?? "").slice(0, 50).split("");
  return {
    step: Number(step),
    tier: (TIERS as readonly string[]).includes(tier ?? "") ? (tier as Tier) : null,
    example: one(sp.ex) === "1" ? 1 : 0,
    sheet: one(sp.sheet) === "1",
    exitDialog: one(sp.dialog) === "exit",
    answers: letters.map((c): Tier | null => (c === "s" ? "strong" : c === "p" ? "partial" : c === "n" ? "needs" : null)),
  };
}

/** Review helpers are honoured in the therapist preview and in development builds only. */
export function reviewAllowed(mode: "live" | "preview"): boolean {
  return mode === "preview" || process.env.NODE_ENV !== "production";
}

/** `?restart=1` (exercise detail "Začať odznova"): drop the draft of this exercise and start over. */
export const wantsRestart = (sp: SearchParams) => one(sp.restart) === "1";
