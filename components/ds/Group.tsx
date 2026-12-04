"use client";

import Link from "next/link";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { Icon } from "./Icon";

const ListCtx = createContext(false);

export interface GroupProps {
  children: ReactNode;
  /** render as <ul>; Row / NumberedStep / SettingsRow / Disclosure then wrap themselves in <li> */
  list?: boolean;
  /** hairline between direct children (default true). Inset per child via --divider-inset (default 16px). */
  dividers?: boolean;
  /** accessible name for the list/region (e.g. the section title id) */
  labelledBy?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

/** DESIGN.md §6.6 group: --surface, radius 14, inset 1px --line, overflow hidden. */
export function Group({ children, list, dividers = true, labelledBy, label, className, style, id }: GroupProps) {
  const cls = ["group", dividers && "group--dividers", className].filter(Boolean).join(" ");
  const aria = { "aria-labelledby": labelledBy, "aria-label": label };
  return (
    <ListCtx.Provider value={!!list}>
      {list ? (
        <ul className={cls} style={style} id={id} {...aria}>
          {children}
        </ul>
      ) : (
        <div className={cls} style={style} id={id} {...aria}>
          {children}
        </div>
      )}
    </ListCtx.Provider>
  );
}

/** true when rendered inside <Group list> → items must wrap themselves in <li>. */
export const useInList = () => useContext(ListCtx);

/** Wraps an item in <li> when inside a list Group; keeps the divider class on the outermost element. */
export function GroupItem({ className, children }: { className?: string; children: ReactNode }) {
  const inList = useInList();
  return inList ? <li className={className}>{children}</li> : <>{children}</>;
}

export type RowTrailing = "chevron" | "check" | "none" | ReactNode;

export interface RowProps {
  /** navigation target (renders next/link) */
  href?: string;
  /** action (renders <button>) */
  onClick?: () => void;
  /** leading 28px column, e.g. the exercise number (13/600 --soft, tabular) */
  lead?: ReactNode;
  /** leading 40px avatar column instead of `lead` (identity row, DESIGN-WEB §2.4) */
  avatar?: ReactNode;
  title: ReactNode;
  /** `foot` --soft text under the title; wrap each segment in <span className="row__meta-item"> */
  meta?: ReactNode;
  /**
   * 'chevron' (20px, --line-strong) default for links/buttons, 'check' = done
   * (22px check-circle, --soft), 'none', or any node.
   */
  trailing?: RowTrailing;
  /** accessible label of the trailing state, e.g. t('exercise.done') for the check */
  trailingLabel?: string;
  /** title may wrap (it is clamped to two lines either way) */
  wrap?: boolean;
  /** next/link prefetch */
  prefetch?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-current"?: "page" | "step" | "true";
}

/**
 * DESIGN.md §6.6 list row. Grid `28px 1fr 24px` (lead), `40px 1fr 24px` (avatar)
 * or `1fr 24px` (plain row), min-height 64, padding 10/14/10/16; divider inset
 * 54 / 68 / 16. The whole row is one link or button.
 */
export function Row({ href, onClick, lead, avatar, title, meta, trailing, trailingLabel, wrap, prefetch, className, ...aria }: RowProps) {
  const interactive = href != null || onClick != null;
  const tr = trailing === undefined ? (interactive ? "chevron" : "none") : trailing;
  const hasAvatar = avatar != null;
  const hasLead = !hasAvatar && lead != null;
  const cls = [
    "row",
    hasLead && "row--lead",
    hasAvatar && "row--avatar",
    wrap && "row--wrap",
    tr === "none" && "row--no-trail",
    tr !== "none" && tr !== "chevron" && tr !== "check" && "row--custom-trail",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const body = (
    <>
      {hasAvatar ? <span className="row__lead">{avatar}</span> : hasLead && <span className="row__lead ds-num">{lead}</span>}
      <span className="row__text">
        <span className="row__title">{title}</span>
        {meta != null && <span className="row__meta">{meta}</span>}
      </span>
      {tr === "chevron" ? (
        <Icon name="chevron-right" size={20} className="row__chevron" />
      ) : tr === "check" ? (
        <Icon name="check-circle" size={22} className="row__check" label={trailingLabel} />
      ) : tr === "none" ? null : (
        <span className="row__trail">{tr}</span>
      )}
    </>
  );
  const el =
    href != null ? (
      <Link className={cls} href={href} prefetch={prefetch} {...aria}>
        {body}
      </Link>
    ) : onClick != null ? (
      <button type="button" className={cls} onClick={onClick} {...aria}>
        {body}
      </button>
    ) : (
      <div className={cls} {...aria}>
        {body}
      </div>
    );
  const itemCls = ["ds-row-item", hasLead && "ds-row-item--lead", hasAvatar && "ds-row-item--avatar"].filter(Boolean).join(" ");
  return <GroupItem className={itemCls}>{el}</GroupItem>;
}
