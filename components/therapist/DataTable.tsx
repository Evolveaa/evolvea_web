import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon } from "@/components/ds";

/**
 * DESIGN-WEB §2.15 data table: a DS group whose first row is a header.
 * Real <table> markup (with explicit roles, because the rows are laid out as a
 * CSS grid), `<th scope="col">`, the row link in the first cell stretched over
 * the whole row. Below 900 px the table collapses to identity rows: the
 * primary cell, an optional reason line, then the cells marked `narrow: "meta"` joined with " · ", then an optional actions line.
 * Server-compatible (no hooks).
 */
export interface TableColumn {
  key: string;
  label: ReactNode;
  /** right-aligned tabular numbers */
  align?: "end";
  /** width in the grid (default minmax(0, 1fr)) */
  width?: string;
  /**
   * collapsed layout: "meta" (default) joins the cell into the meta run,
   * "hide" drops it, "reason" puts it on its own full-width line under the
   * name (before the meta), "actions" puts it on a last full-width line.
   */
  narrow?: "meta" | "hide" | "reason" | "actions";
}

export interface TableRow {
  key: string;
  /** whole row is a link when set */
  href?: string;
  /** accessible name of the row link (default: the text of the primary cell) */
  linkLabel?: string;
  /** rendered before the primary cell's content (avatar) */
  lead?: ReactNode;
  cells: Record<string, ReactNode>;
}

export function DataTable({
  columns,
  rows,
  label,
  labelledBy,
  className,
  footer,
}: {
  columns: TableColumn[];
  rows: TableRow[];
  label?: string;
  labelledBy?: string;
  className?: string;
  /** last line inside the group (a plain link such as "Zobraziť všetkých 9") */
  footer?: ReactNode;
}) {
  const linked = rows.some((r) => r.href);
  const widths = [...columns.map((c) => c.width ?? "minmax(0, 1fr)"), ...(linked ? ["20px"] : [])];
  const isMeta = (c: TableColumn, i: number) => i > 0 && (c.narrow === undefined || c.narrow === "meta");
  const firstMeta = columns.findIndex(isMeta);
  const lastMeta = columns.reduce((acc, c, i) => (isMeta(c, i) ? i : acc), -1);
  const narrowOf = (c: TableColumn, i: number) => (i === 0 ? "primary" : (c.narrow ?? "meta"));
  return (
    <div className={["group tp-table", className].filter(Boolean).join(" ")} style={{ "--tp-cols": widths.join(" ") } as CSSProperties}>
      <table className="tp-table__table" role="table" aria-label={label} aria-labelledby={labelledBy}>
        <thead role="rowgroup" className="tp-table__head">
          <tr role="row">
            {columns.map((c) => (
              <th key={c.key} role="columnheader" scope="col" data-align={c.align} data-narrow={c.narrow && c.narrow !== "meta" ? c.narrow : undefined}>
                {c.label}
              </th>
            ))}
            {linked && <th role="columnheader" scope="col" aria-hidden="true" className="tp-table__chev-col" />}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((r) => (
            <tr key={r.key} role="row" className={r.href ? "tp-table__row tp-table__row--link" : "tp-table__row"}>
              {columns.map((c, i) => (
                <td
                  key={c.key}
                  role="cell"
                  data-align={c.align}
                  data-narrow={narrowOf(c, i)}
                  data-first-meta={i === firstMeta ? "" : undefined}
                  data-last-meta={i === lastMeta ? "" : undefined}
                >
                  {i === 0 ? (
                    r.href ? (
                      <Link href={r.href} className="tp-table__link" aria-label={r.linkLabel}>
                        {r.lead}
                        <span className="tp-table__primary">{r.cells[c.key]}</span>
                      </Link>
                    ) : (
                      <span className="tp-table__link">
                        {r.lead}
                        <span className="tp-table__primary">{r.cells[c.key]}</span>
                      </span>
                    )
                  ) : (
                    r.cells[c.key]
                  )}
                </td>
              ))}
              {linked && (
                <td role="cell" className="tp-table__chev-col" data-narrow="chev" aria-hidden="true">
                  {r.href && <Icon name="chevron-right" size={20} className="tp-table__chev" />}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {footer != null && <div className="tp-table__foot">{footer}</div>}
    </div>
  );
}

/** Two-line primary cell: title 500 and an optional `foot` meta line (one line each, ellipsis). */
export function CellTitle({ title, meta }: { title: ReactNode; meta?: ReactNode }) {
  return (
    <>
      <span className="tp-cell-title">{title}</span>
      {meta != null && <span className="tp-cell-meta">{meta}</span>}
    </>
  );
}

/** "2 z 8" over a 72 × 4 track (DESIGN-WEB §2.16). Therapist only. */
export function AdherenceMeter({ done, target, label }: { done: number; target: number; label: string }) {
  const pct = target > 0 ? Math.min(100, Math.round((100 * done) / target)) : 0;
  return (
    <span className="tp-meter" role="img" aria-label={label}>
      <span className="tp-meter__n ds-num" aria-hidden="true">
        {label}
      </span>
      <span className="tp-meter__track" aria-hidden="true">
        <span className="tp-meter__fill" style={{ width: `${pct}%` }} />
      </span>
    </span>
  );
}
