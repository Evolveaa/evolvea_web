import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/** DESIGN.md §6.10 skill chip: 32 high, full radius, --surface + hairline, 14/500. Not interactive. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={className ? `ds-chip ${className}` : "ds-chip"}>{children}</span>;
}

/** Wrapping list of chips (8px gap). Renders <ul> with <li> chips for screen readers. */
export function ChipList({ items, label, className }: { items: ReactNode[]; label?: string; className?: string }) {
  return (
    <ul className={className ? `chip-list ${className}` : "chip-list"} aria-label={label}>
      {items.map((it, i) => (
        <li key={i} className="ds-chip">
          {it}
        </li>
      ))}
    </ul>
  );
}

/**
 * DESIGN.md §6.10 tag: 24 high, radius 7, --fill, 12/600 --soft. Neutral for every
 * status (DESIGN-WEB §2.6). `tone="inverse"` = the main triage reason (§2.17).
 */
export function Tag({
  children,
  className,
  tone = "neutral",
  icon,
}: {
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "inverse";
  icon?: IconName;
}) {
  return (
    <span className={["tag", tone === "inverse" && "tag--inverse", className].filter(Boolean).join(" ")}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}
