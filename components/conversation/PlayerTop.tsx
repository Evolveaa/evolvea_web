"use client";

import type { ReactNode } from "react";
import { Ic } from "@/components/ios/ui";

/**
 * Top bar of the player: the × circle, the progress as one segment per question (the segments up to the current
 * question are blue; it says where you are, not how it went) and an optional trailing circle (the story or the pictures).
 * Without `questions` (the story screen) there is no progress yet.
 */
export function PlayerTop({
  onClose,
  closeLabel,
  questions,
  position,
  aside,
  plain,
}: {
  onClose: () => void;
  closeLabel: string;
  /** number of questions = segments (0: no progress bar) */
  questions: number;
  /** 0 before the first question, 1…n on a question, n + 1 on the wrap-up */
  position: number;
  aside?: ReactNode;
  plain?: boolean;
}) {
  return (
    <header className={plain ? "ap-ptop ap-ptop--plain" : "ap-ptop"}>
      <div className="ap-ptop__in">
        <button type="button" className="ap-circle" aria-label={closeLabel} onClick={onClose}>
          <Ic.x size={13} />
        </button>
        {questions > 0 ? (
          <div className="ap-segs" aria-hidden="true">
            {Array.from({ length: questions }, (_, i) => (
              <i key={i} className={i < position ? "on" : undefined} />
            ))}
          </div>
        ) : (
          <div style={{ flex: 1 }} />
        )}
        {aside}
      </div>
    </header>
  );
}
