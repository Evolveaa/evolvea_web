import {
  AREAS,
  STIMULUS_KINDS,
  isConversationSlug,
  type Area,
  type ConversationContent,
  type StimulusKind,
} from "./types";

/**
 * Validation of the DB descriptor `exercises.content` of a conversation
 * exercise (REDESIGN §2.3). Pure; shared by `parseExerciseContent`
 * (lib/exercises/types.ts) and `isConversationContent` (./session.ts).
 */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isCount = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Readable problem with the descriptor, or null when it is valid. */
export function conversationContentProblem(json: unknown): string | null {
  if (!isRecord(json)) return "content must be an object";
  if (json.type !== "conversation") return "content.type must be conversation";
  if (!isConversationSlug(json.slug)) return "slug must match cv-NN";
  if (!(AREAS as readonly unknown[]).includes(json.area)) return `bad area ${String(json.area)}`;
  if (!(STIMULUS_KINDS as readonly unknown[]).includes(json.stimulusKind))
    return `bad stimulusKind ${String(json.stimulusKind)}`;
  if (!isCount(json.questionCount, 1, 50)) return "questionCount must be a positive integer";
  if (!isCount(json.pictureCount, 0, 50)) return "pictureCount must be a non-negative integer";
  if (json.stimulusKind === "pictures" && json.pictureCount === 0)
    return "pictures stimulus needs pictureCount > 0";
  if (json.stimulusKind !== "pictures" && json.pictureCount !== 0)
    return "pictureCount must be 0 unless stimulusKind is pictures";
  return null;
}

/** Normalised descriptor (unknown extra keys dropped), or null when invalid. */
export function toConversationContent(json: unknown): ConversationContent | null {
  if (conversationContentProblem(json) !== null) return null;
  const c = json as Record<string, unknown>;
  return {
    type: "conversation",
    slug: c.slug as string,
    area: c.area as Area,
    stimulusKind: c.stimulusKind as StimulusKind,
    questionCount: c.questionCount as number,
    pictureCount: c.pictureCount as number,
  };
}
