import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export interface SectionHeaderProps {
  title: ReactNode;
  /** with `total`: renders "done z total" (foot, --soft, tabular) on the right */
  done?: number;
  total?: number;
  /** anything else on the right instead of the count (e.g. the tier legend, a plain link) */
  aside?: ReactNode;
  /** id on the heading, to label the following Group via `labelledBy` */
  id?: string;
  /** heading level (default 2) */
  level?: 2 | 3;
  /** drop the 26px top margin (first section right under a title) */
  flush?: boolean;
  className?: string;
}

/** DESIGN.md §6.7: `section` title left, optional count right; margin 26 top, 10 bottom. Server-compatible. */
export function SectionHeader({ title, done, total, aside, id, level = 2, flush, className }: SectionHeaderProps) {
  const t = useTranslations("ev");
  const H = level === 2 ? "h2" : "h3";
  const hasCount = done != null && total != null;
  return (
    <div className={["section-header", flush && "section-header--flush", className].filter(Boolean).join(" ")}>
      <H id={id} className="section-header__title t-section">
        {title}
      </H>
      {hasCount ? (
        <span className="section-header__aside t-foot t-soft ds-num">
          <span aria-hidden="true">{t("common.nOfTotal", { n: done, total })}</span>
          <span className="visually-hidden">{t("common.doneOfTotal", { n: done, total })}</span>
        </span>
      ) : aside != null ? (
        <div className="section-header__aside">{aside}</div>
      ) : null}
    </div>
  );
}

/** DESIGN-WEB §2.7 day header ("Dnes", "Včera", "Streda 2. decembra"): `over` --soft. */
export function DayHeader({ children, id, as: As = "h3" }: { children: ReactNode; id?: string; as?: "h2" | "h3" | "h4" | "p" }) {
  return (
    <As id={id} className="ds-day">
      {children}
    </As>
  );
}
