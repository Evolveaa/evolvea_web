import { useTranslations } from "next-intl";
import { TIERS, type Tier } from "@/lib/conversation/types";
import { Group } from "./Group";

export { countTiers } from "@/lib/conversation/session";

/** strong / partial / needs counts (skipped answers are not drawn). */
export type TierCountsValue = Record<Tier, number>;

/**
 * DESIGN.md §6.16: disc (strong) / half-filled ring (partial) / empty ring (needs).
 * 18px in choices and counts, 14px in therapist answer lists, 12px in the switch
 * and legends. Always next to its written label; aria-hidden.
 */
export function TierGlyph({ tier, size = 18, className }: { tier: Tier; size?: 18 | 14 | 12; className?: string }) {
  return (
    <span
      className={["tier-glyph", `tier-glyph--${tier}`, size === 12 && "tier-glyph--sm", size === 14 && "tier-glyph--xs", className]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    />
  );
}

export interface TierBarProps {
  counts: TierCountsValue;
  /** 'md' = 8px full width (summary), 'sm' = 6 × 64 (history rows) */
  size?: "md" | "sm";
  className?: string;
}

/**
 * DESIGN.md §6.23 stacked bar: strong → partial → needs, widths proportional,
 * 2px gaps, zero-count segments not rendered. role="img" with the
 * `progress.itemTiers` label. Server-compatible.
 */
export function TierBar({ counts, size = "md", className }: TierBarProps) {
  const t = useTranslations("ev");
  const label = t("progress.itemTiers", { strong: counts.strong, partial: counts.partial, needs: counts.needs });
  return (
    <span className={["tier-bar", size === "sm" && "tier-bar--sm", className].filter(Boolean).join(" ")} role="img" aria-label={label}>
      {TIERS.filter((k) => counts[k] > 0).map((k) => (
        <span key={k} className={`tier-bar__seg tier-bar__seg--${k}`} style={{ flexGrow: counts[k] }} />
      ))}
    </span>
  );
}

/**
 * Summary group (wrap-up, reports): the 8px bar (padding 16/16/10) and three
 * count rows (glyph · `row` label · 16/600 tabular number, min-height 44).
 */
export function TierCounts({ counts, className }: { counts: TierCountsValue; className?: string }) {
  const t = useTranslations("ev");
  return (
    <Group dividers={false} className={className ? `tier-counts ${className}` : "tier-counts"}>
      <div className="tier-counts__bar">
        <TierBar counts={counts} />
      </div>
      <ul className="tier-counts__list">
        {TIERS.map((k) => (
          <li key={k} className="tier-count">
            <TierGlyph tier={k} />
            <span className="tier-count__label">{t(`tier.${k}.name`)}</span>
            <span className="tier-count__n ds-num">{counts[k]}</span>
          </li>
        ))}
      </ul>
    </Group>
  );
}

/**
 * Legend: 12px glyph + 12/16 --soft label, 14 gap. Pass `labels` for compact
 * names; default = the short tier names (Silná / Čiastočná / Potrebuje oporu).
 */
export function TierLegend({ labels, className }: { labels?: Partial<Record<Tier, string>>; className?: string }) {
  const t = useTranslations("ev");
  return (
    <ul className={className ? `tier-legend ${className}` : "tier-legend"}>
      {TIERS.map((k) => (
        <li key={k}>
          <TierGlyph tier={k} size={12} />
          <span>{labels?.[k] ?? t(`tier.${k}.short`)}</span>
        </li>
      ))}
    </ul>
  );
}
