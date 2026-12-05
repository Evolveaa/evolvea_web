import type { ReactNode } from "react";
import { V2Sprite } from "./Sphere";

/**
 * The container for Design v2 screens: `container: scr / inline-size`, so every v2 piece
 * switches mobile → desktop with one `@container scr (min-width: 900px)` (SPEC intro, §3).
 * Also carries the shared sphere sprite that covers and the rail card reference. Wrap every
 * v2 page / layout in exactly one (the parent shell does).
 */
export function V2Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={["v2-screen", className].filter(Boolean).join(" ")}>
      <V2Sprite />
      {children}
    </div>
  );
}
