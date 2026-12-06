"use client";

import { useTranslations } from "next-intl";
import { ConversationMap, V2Icon, type NodeState } from "@/components/v2";
import { conversationNumber } from "@/components/v2";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { useDraftSource } from "./progressDraft";

/**
 * The conversation map with the unfinished conversation as a half node ("Rozpracované"). A conversation that was
 * finished before keeps its filled node while it is being repeated. The legend names only states the map shows:
 * "Rozpracované" appears only while a node is half done.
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
  const tv = useTranslations("evV2.map");
  const draft = useDraftSource(childId, hint, forceHint);
  const next = { ...states };
  if (draft) {
    const n = conversationNumber(draft.slug);
    if (n && (next[n] ?? "todo") === "todo") next[n] = "half";
  }
  const hasHalf = Object.values(next).includes("half");
  return (
    <div className="v2-pg-map">
      <ConversationMap states={next} titles={titles} legend={false} className="v2-pg-map__m" />
      <div className="v2-legend" aria-hidden="true">
        <span>
          <i className="v2-node v2-node--done">
            <V2Icon name="check" />
          </i>
          {tv("done")}
        </span>
        {hasHalf && (
          <span>
            <i className="v2-node v2-node--half" />
            {tv("half")}
          </span>
        )}
        <span>
          <i className="v2-node v2-node--todo" />
          {tv("todo")}
        </span>
      </div>
    </div>
  );
}
