"use client";

import { useTranslations } from "next-intl";
import { useTextScale } from "@/components/ds";
import { TEXT_SCALES, textScaleIndex } from "@/lib/ui/textScale";
import { Segmented } from "./Segmented";

const STEPS = [0, 1, 2] as const;
const NAMES = ["small", "normal", "large"] as const;

/**
 * The text-size control, one component for Profil and the player's "Aa" popover: three steps (Menší · Bežný · Väčší)
 * as a segmented radio group with a visible selected state and an aria-label. `labels` shows the names next to the
 * "A" (the player); without it the name is read out only (Profil, where the row's own label is visible). The fourth
 * step (1.3) is still honoured when a cookie holds it and is shown as the largest one.
 */
export function TextSizeSegmented({ labels = false, className }: { labels?: boolean; className?: string }) {
  const te = useTranslations("ev");
  const { scale, setScale } = useTextScale();
  const index = Math.min(2, textScaleIndex(scale));
  return (
    <Segmented<string>
      variant="compact"
      label={te("player.textSize")}
      value={String(index)}
      options={STEPS.map((i) => ({
        value: String(i),
        label: (
          <>
            <span aria-hidden="true" className="v2-pf-a" data-step={i}>
              A
            </span>
            {labels ? <span>{te(`settings.textSize.${NAMES[i]}`)}</span> : <span className="visually-hidden">{te(`settings.textSize.${NAMES[i]}`)}</span>}
          </>
        ),
      }))}
      onChange={(v) => setScale(TEXT_SCALES[Number(v)])}
      className={className}
    />
  );
}
