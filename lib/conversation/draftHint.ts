import { isConversationSlug } from "./types";

/**
 * A tiny cookie mirror of the local draft (slug + step only, never answers),
 * so the server can render the home "continue" card directly instead of the
 * card jumping after hydration. The draft itself stays in localStorage
 * (draft.ts); this is only a rendering hint and is re-checked on the client.
 */
export interface DraftHint {
  slug: string;
  step: number;
}

export const draftHintCookie = (childId: string) => `evcv_${childId.replace(/[^a-f0-9-]/gi, "")}`;

export function encodeDraftHint(h: DraftHint): string {
  return `${h.slug}.${h.step}`;
}

export function parseDraftHint(raw: string | undefined | null): DraftHint | null {
  if (!raw) return null;
  const m = /^(cv-\d{2})\.(\d{1,3})$/.exec(raw);
  if (!m || !isConversationSlug(m[1])) return null;
  return { slug: m[1], step: Number(m[2]) };
}
