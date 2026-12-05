import type { ReactNode } from "react";
import type { V2IconName } from "@/lib/v2/art";
import { areaClass } from "./Area";
import type { AreaOrDomain } from "@/lib/v2/areas";
import { V2Icon } from "./V2Icon";

export interface Fact {
  icon: V2IconName;
  /** the Fraunces numeral: "6–8", "8–12", "8" */
  value: ReactNode;
  /** ONE word: "rokov", "minút", "otázok" */
  unit: ReactNode;
}

/**
 * Three fact tiles across (SPEC §2 text-reduction, §4 Detail): icon in the area ink, a Fraunces numeral and a
 * one-word unit. Never a sentence. Wrap in a `<dl>`-free grid; each tile reads as "6–8 rokov".
 */
export function FactTiles({ facts, area, className }: { facts: readonly Fact[]; area?: AreaOrDomain; className?: string }) {
  return (
    <div className={["v2-facts", area && areaClass(area), className].filter(Boolean).join(" ")}>
      {facts.map((f, i) => (
        <div key={i} className="v2-fact">
          <V2Icon name={f.icon} />
          <b>{f.value}</b>
          <span>{f.unit}</span>
        </div>
      ))}
    </div>
  );
}
