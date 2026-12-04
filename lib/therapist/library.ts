import type { Json } from "../database.types";
import { contentItemCount, tryParseExerciseContent } from "../exercises/types";
import type { Area } from "../conversation/types";
import { conversationInfo } from "./conversation";

/** What the library and the plan builder need to know about an exercise's content. */
export interface ContentFacts {
  kind: "conversation" | "exercise";
  area: Area | null;
  /** "cv-06" for conversation exercises, otherwise null */
  slug: string | null;
  /** questions (conversation) or tasks (other types); 0 = unknown */
  count: number;
}

/**
 * Recognises the 20 conversation exercises by their `content.type` (REDESIGN
 * §2.9) and counts the items of every other type. Only a built-in row counts
 * as a conversation: a copy owned by a therapist (which cannot be edited or
 * played properly) is treated as a plain exercise. Never throws: a malformed
 * jsonb degrades to `{ kind: "exercise", count: 0 }`.
 */
export function contentFacts(content: Json, isBuiltin: boolean): ContentFacts {
  const conv = isBuiltin ? conversationInfo(content) : null;
  if (conv) return { kind: "conversation", area: conv.area, slug: conv.slug, count: conv.questionCount };
  const parsed = tryParseExerciseContent(content);
  return { kind: "exercise", area: null, slug: null, count: parsed ? contentItemCount(parsed) : 0 };
}

/** Ages offered by the age filter (exercises exist for 3–15; children use 4–12). */
export const FILTER_AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** Orders conversation exercises by their number (cv-01 … cv-20); unnumbered ones go last, by title. */
export function byConversationNumber(a: { slug?: string | null; title: string }, b: { slug?: string | null; title: string }): number {
  const n = (x: { slug?: string | null }) => {
    const m = /(\d+)$/.exec(x.slug ?? "");
    return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
  };
  const d = n(a) - n(b);
  return Number.isNaN(d) || d === 0 ? a.title.localeCompare(b.title) : d;
}
