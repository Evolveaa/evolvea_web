import type { CSSProperties, ReactNode } from "react";

export interface Fact {
  label: ReactNode;
  value: ReactNode;
}

/** DESIGN.md §6.11: one group split into equal cells by hairlines; <dl>. Cells: Formát · Vek · Trvanie. */
export function FactStrip({ items, className }: { items: Fact[]; className?: string }) {
  return (
    <dl
      className={className ? `group fact-strip ${className}` : "group fact-strip"}
      style={{ "--fact-count": items.length } as CSSProperties}
    >
      {items.map((f, i) => (
        <div key={i} className="fact-strip__cell">
          <dt className="fact-strip__label">{f.label}</dt>
          <dd className="fact-strip__value">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface Stat {
  value: ReactNode;
  /** optional "z 20" after the number (15/500 --soft) */
  of?: ReactNode;
  label: ReactNode;
}

/**
 * DESIGN.md §6.24 stat strip: one group, equal cells split by hairlines,
 * padding 14/16, `stat` number + `foot` --soft label. Four cells (therapist,
 * DESIGN-WEB §5.4) wrap into 2 × 2 on phones.
 */
export function StatStrip({ items, className, label }: { items: Stat[]; className?: string; label?: string }) {
  return (
    <dl
      className={["group ds-stat-strip", items.length > 2 && "ds-stat-strip--many", className].filter(Boolean).join(" ")}
      style={{ "--stat-count": items.length } as CSSProperties}
      aria-label={label}
    >
      {items.map((s, i) => (
        <div key={i} className="ds-stat-strip__cell">
          <dt className="ds-stat-strip__label">{s.label}</dt>
          <dd className="t-stat">
            {s.value}
            {s.of != null && <span className="ds-stat-strip__of"> {s.of}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** DESIGN-WEB §2.12 key–value list: rows `1fr auto`, min-height 48, label --soft, value 500, divider inset 16. */
export function KeyValueList({ items, className }: { items: Fact[]; className?: string }) {
  return (
    <dl className={["group group--dividers ds-kv", className].filter(Boolean).join(" ")}>
      {items.map((f, i) => (
        <div key={i} className="ds-kv__row">
          <dt className="ds-kv__label">{f.label}</dt>
          <dd className="ds-kv__value">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
