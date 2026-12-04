import type { ReactNode } from "react";

export interface BottomDockProps {
  children: ReactNode;
  /** 28px gradient fade above the dock (default true) */
  fade?: boolean;
  /** 'player' keeps the dock column at the player width; 'column' (default) the tab/detail column */
  width?: "column" | "player";
  /** desktop (≥1100): render inline under the content instead of docked (detail screen, §9) */
  inlineOnDesktop?: boolean;
  className?: string;
}

/**
 * DESIGN.md §6.4: sticky bottom container for the screen's one primary button.
 * Put it as the LAST child of a `.l-screen` (min-height 100dvh flex column) so it
 * sticks to the viewport bottom while the document scrolls. Safe-area aware.
 */
export function BottomDock({ children, fade = true, width = "column", inlineOnDesktop, className }: BottomDockProps) {
  const cls = ["dock", fade && "dock--fade", width === "player" && "dock--player", inlineOnDesktop && "dock--inline-desktop", className]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls}>
      <div className="dock__inner">{children}</div>
    </div>
  );
}
