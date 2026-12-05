import type { AreaOrDomain } from "@/lib/v2/areas";
import { areaClass } from "./Area";

/**
 * Position line (`.prog`): `total` segments, those before `current` filled in the area mark, `current` at 40 %.
 * It says where you ARE ("Otázka 3 z 8"), not how well you did: the one allowed "x z y" (SPEC §0.3).
 * Decorative: print the text label next to it. The fill animates only as a result of the parent's tap.
 */
export function PositionLine({ total, current, area, className }: { total: number; current: number; area?: AreaOrDomain; className?: string }) {
  return (
    <div className={["v2-prog", area && areaClass(area), className].filter(Boolean).join(" ")} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i + 1 < current ? "is-on" : i + 1 === current ? "is-now" : undefined} />
      ))}
    </div>
  );
}
