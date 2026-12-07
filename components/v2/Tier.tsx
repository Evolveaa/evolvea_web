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

/** Hollow dash: the marker of a skipped question ("Preskočené"). Decorative, always next to its written label. */
export function V2SkippedGlyph({ className }: { className?: string }) {
  return <i className={["v2-g", "v2-g--skipped", className].filter(Boolean).join(" ")} aria-hidden="true" />;
}

/**
 * The quiet tally of one conversation: one dot per question (filled / half / outline for the three levels, a hollow
 * dash for a skipped one), strongest first. No numbers, no percentages; `label` is the spoken summary.
 */
export function TierTally({ answers, label, className }: { answers: readonly (Tier | null)[]; label: string; className?: string }) {
  const rank = (a: Tier | null) => (a === null ? TIERS.length : TIERS.indexOf(a));
  const sorted = [...answers].sort((a, b) => rank(a) - rank(b));
  return (
    <span className={["v2-tally", className].filter(Boolean).join(" ")} role="img" aria-label={label}>
      {sorted.map((a, i) => (a ? <V2TierGlyph key={i} tier={a} /> : <V2SkippedGlyph key={i} />))}
    </span>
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
