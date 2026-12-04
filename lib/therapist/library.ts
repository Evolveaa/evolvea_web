import type { Json } from "../database.types";
import { contentItemCount, tryParseExerciseContent } from "../exercises/types";
import type { Area } from "../conversation/types";
import { conversationInfo } from "./conversation";

/** What the library and the plan builder need to know about an exercise's content. */
export interface ContentFacts {
  kind: "conversation" | "exercise";
  area: Area | null;
  /** questions (conversation) or tasks (other types); 0 = unknown */
  count: number;
}

/**
 * Recognises the 20 conversation exercises by their `content.type` (REDESIGN
 * §2.9) and counts the items of every other type. Never throws: a malformed
 * jsonb degrades to `{ kind: "exercise", count: 0 }`.
 */
export function contentFacts(content: Json): ContentFacts {
  const conv = conversationInfo(content);
  if (conv) return { kind: "conversation", area: conv.area, count: conv.questionCount };
  const parsed = tryParseExerciseContent(content);
  return { kind: "exercise", area: null, count: parsed ? contentItemCount(parsed) : 0 };
}

/** Ages offered by the age filter (exercises exist for 3–15; children use 4–12). */
export const FILTER_AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
