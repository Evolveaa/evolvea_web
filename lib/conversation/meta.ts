import type { ConversationExercise, ConversationSummary } from "./types";

/**
 * Pure presentation helpers for conversation exercises (ported from
 * evolvea_app/src/core/content.ts and src/screens/exerciseMeta.ts).
 * Labels stay in next-intl; these return keys or raw content strings.
 */

type WithFormat = Pick<ConversationExercise, "format">;
type WithTime = Pick<ConversationExercise, "time">;
type WithMaterials = Pick<ConversationExercise, "materials">;

/** Exercise 5 is a short reflection meant to follow another exercise (never recommended first). */
export const REFLECTION_SLUG = "cv-05";
export const isReflection = (ex: { slug: string }) => ex.slug === REFLECTION_SLUG;

/** One-word format kinds, translated as `ev.format.<kind>` (DESIGN §6.6). */
export type FormatKind =
  | "pictureStory"
  | "picture"
  | "riddle"
  | "wordGame"
  | "dilemma"
  | "reflection"
  | "task"
  | "story";

/**
 * Short format kind derived from the long (sk or en) format string, e.g.
 * "Obrázkový príbeh" → `pictureStory`. null → show `format` as is.
 */
export function formatKind(ex: WithFormat): FormatKind | null {
  const f = ex.format.toLowerCase();
  if (/obrázkový príbeh|picture sequence/.test(f)) return "pictureStory";
  if (/obrázok|picture/.test(f)) return "picture";
  if (/hádank|puzzle|guessing game/.test(f)) return "riddle";
  if (/slovná hra|word game/.test(f)) return "wordGame";
  if (/dilem/.test(f)) return "dilemma";
  if (/metakognit|úvah|reflection|metacognit/.test(f)) return "reflection";
  if (/otvoren|open-ended|predpoveď|predict/.test(f)) return "task";
  if (/príbeh|story/.test(f)) return "story";
  return null;
}

/** "10–15 min" → "10–15" (for `{n} min` style labels). */
export const minutesOf = (ex: WithTime): string => ex.time.replace(/\s*min\.?\s*$/i, "").trim();

const NO_MATERIALS = /^\s*(žiadne|none|nothing|no materials needed)\.?\s*$|^\s*(nič netreba|nothing needed|nichts nötig|nichts benötigt|keine)\b/i;

/** Materials text, or null when the exercise needs none. */
export function materialsOf(ex: WithMaterials): string | null {
  const m = ex.materials.trim();
  return !m || NO_MATERIALS.test(m) ? null : m;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** "Veta na tento týždeň": the sentence of the conversation finished last, for seven days; then it quietly goes away. */
export function weekSentence(
  list: readonly ConversationSummary[],
  progress: ReadonlyMap<string, { lastAt: string }>,
  now: number = Date.now(),
): ConversationSummary | null {
  let best: { at: number; c: ConversationSummary } | null = null;
  for (const c of list) {
    const at = Date.parse(progress.get(c.slug)?.lastAt ?? "");
    if (!c.takeaway || !Number.isFinite(at) || now - at > WEEK_MS) continue;
    if (!best || at > best.at) best = { at, c };
  }
  return best?.c ?? null;
}

/** Catalog entry of a bundle (no question text). */
export function toSummary(ex: ConversationExercise): ConversationSummary {
  return {
    slug: ex.slug,
    n: ex.n,
    lang: ex.lang,
    area: ex.area,
    title: ex.title,
    format: ex.format,
    ageMin: ex.ageMin,
    ageMax: ex.ageMax,
    time: ex.time,
    skills: ex.skills,
    materials: ex.materials,
    stimulusKind: ex.stimulusKind,
    questionCount: ex.questions.length,
    pictureCount: ex.pictures?.length ?? 0,
    ...(ex.takeaway ? { takeaway: ex.takeaway } : {}),
  };
}
