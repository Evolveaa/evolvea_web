"use client";

import type { ReactNode } from "react";
import { useScrolled } from "@/components/ios/useScrolled";
import { Ic } from "@/components/ios/ui";

/**
 * Top bar of the player: the × circle, the progress as one segment per question (the segments up to the current
 * question are blue; it says where you are, not how it went) and an optional trailing circle (the story or the pictures).
 * Without `questions` (the story screen) there is no progress yet: the conversation's title fades in once the page scrolls.
 * The bar takes the translucent material while content scrolls under it. The trailing slot is always reserved while
 * there is progress, so the segments never change width between steps.
 */
export function PlayerTop({
  onClose,
  closeLabel,
  questions,
  position,
  aside,
  title,
  titleLang,
}: {
  onClose: () => void;
  closeLabel: string;
  /** number of questions = segments (0: no progress bar) */
  questions: number;
  /** 0 before the first question, 1…n on a question, n + 1 on the wrap-up */
  position: number;
  aside?: ReactNode;
  /** story screen: shown centred when scrolled */
  title?: string;
  titleLang?: string;
}) {
  const scrolled = useScrolled();
  return (
    <header className="ap-ptop" data-scrolled={scrolled}>
      <div className="ap-ptop__in">
        <button type="button" className="ap-circle" aria-label={closeLabel} onClick={onClose}>
          <Ic.x size={13} />
        </button>
        {questions > 0 ? (
          <>
            <div className="ap-segs" aria-hidden="true">
              {Array.from({ length: questions }, (_, i) => (
                <i key={i} className={i < position ? "on" : undefined} />
              ))}
            </div>
            {aside ?? <span className="ap-circle" style={{ visibility: "hidden" }} aria-hidden="true" />}
          </>
        ) : (
          <>
            {title && (
              <span className="ap-ptop__title" lang={titleLang} aria-hidden="true">
                {title}
              </span>
            )}
            <div style={{ flex: 1 }} />
          </>
        )}
      </div>
    </header>
  );
}
