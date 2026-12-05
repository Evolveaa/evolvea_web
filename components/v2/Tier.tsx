import { useTranslations } from "next-intl";
import type { Tier } from "@/lib/conversation/types";
import { TIERS } from "@/lib/conversation/types";
import { Numeral } from "./Type";
import { V2Icon } from "./V2Icon";

/**
 * Tier glyph (SPEC §0.4): filled disc / half disc with ring / ring. Equal weight; shape, not colour, carries the
 * meaning, and the three hues never rank. Decorative, always next to its written label. 11–22 px via `size`.
 */
export function V2TierGlyph({ tier, size, className }: { tier: Tier; size?: number; className?: string }) {
  return (
    <i
      className={["v2-g", `v2-g--${tier}`, className].filter(Boolean).join(" ")}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="true"
    />
  );
}

export interface TierCountsProp {
  strong: number;
  partial: number;
  needs: number;
}

/**
 * Three EQUAL tiles with the tier tint, glyph, a Fraunces count and the label in tier ink; on desktop a one-word
 * gloss ("celá odpoveď" · "na dobrej ceste" · "pozvánka pomôcť"). The caption "Úroveň opisuje odpoveď, nie dieťa.
 * Žiadna nie je horšia." is part of the component (`caption={false}` only where the page prints it elsewhere).
 * Counts of answers only, never a ratio, percentage or score. Tier names are fixed.
 */
export function TierTiles({ counts, caption = true, className }: { counts: TierCountsProp; caption?: boolean; className?: string }) {
  const t = useTranslations("ev");
  const tv = useTranslations("evV2");
  return (
    <div className={className}>
      <div className="v2-ttiles">
        {TIERS.map((tier) => (
          <div key={tier} className={`v2-ttile v2-ttile--${tier}`}>
            <V2TierGlyph tier={tier} />
            <Numeral>{counts[tier]}</Numeral>
            <b>{t(`tier.${tier}.short`)}</b>
            <span className="v2-cap">{tv(`tiers.${tier}Gloss`)}</span>
          </div>
        ))}
      </div>
      {caption && (
        <p className="v2-cap v2-note">
          <V2Icon name="info" size="xs" />
          {tv("tiers.caption")}
        </p>
      )}
    </div>
  );
}
