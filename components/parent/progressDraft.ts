"use client";

import { useSyncExternalStore } from "react";
import { hasDraftProgress, useConversationDraft } from "@/lib/conversation/draft";
import type { DraftHint } from "@/lib/conversation/draftHint";

/**
 * The unfinished conversation of this child, same rule as the home card (RecommendedCard): the server and the first
 * client render use `hint` (the draft's cookie mirror), after mount the live localStorage draft takes over.
 * `force` (non-production preview switch) keeps the hint.
 */
export function useDraftSource(childId: string, hint: DraftHint | null, force?: boolean): DraftHint | null {
  const live = useConversationDraft(childId);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (force || !hydrated) return hint;
  return live && hasDraftProgress(live) ? { slug: live.slug, step: live.step } : null;
}
