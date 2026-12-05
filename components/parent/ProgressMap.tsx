"use client";

import { ConversationMap, type NodeState } from "@/components/v2";
import { conversationNumber } from "@/components/v2";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { useDraftSource } from "./progressDraft";

/**
 * The conversation map with the unfinished conversation as a half node ("Rozpracované"). A conversation that was
 * finished before keeps its filled node while it is being repeated.
 */
export function ProgressMap({
  states,
  titles,
  childId,
  hint,
  forceHint,
}: {
  states: Partial<Record<number, NodeState>>;
  titles: Partial<Record<number, string>>;
  childId: string;
  hint: DraftHint | null;
  forceHint?: boolean;
}) {
  const draft = useDraftSource(childId, hint, forceHint);
  const next = { ...states };
  if (draft) {
    const n = conversationNumber(draft.slug);
    if (n && (next[n] ?? "todo") === "todo") next[n] = "half";
  }
  return <ConversationMap states={next} titles={titles} />;
}
