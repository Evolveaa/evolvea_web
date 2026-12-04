"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import { GroupItem } from "./Group";
import { Icon } from "./Icon";

export interface SettingsRowProps {
  label: ReactNode;
  /** current value (15 --soft) shown before the chevron */
  value?: ReactNode;
  /** opens a sheet / runs the action (renders <button>) */
  onClick?: () => void;
  /** navigation (renders next/link) */
  href?: string;
  /**
   * inline control instead of value + chevron (e.g. <TextSizeControl/>, <Switch/>).
   * The row is then static; pass the given label id to the control:
   * `control={(id) => <Switch labelledBy={id} … />}`.
   */
  control?: ReactNode | ((labelId: string) => ReactNode);
  /** action row ("Odhlásiť sa", "Vymazať údaje dieťaťa"): --accent 500, no chevron */
  action?: boolean;
  /** link row closing a group (DESIGN-WEB §2.4): --accent label, --soft value, chevron */
  link?: boolean;
  /** 8px accent dot before the value (unread messages; DESIGN-WEB §3.4) */
  dot?: boolean;
  /** optional small `foot` --soft line under the label */
  hint?: ReactNode;
  /** submit button inside a <form> (e.g. sign-out server action) instead of a plain button */
  type?: "button" | "submit";
  className?: string;
}

/**
 * DESIGN.md §6.25: min-height 52, padding 0 12 0 16, label `row`, value 15 --soft +
 * 18px chevron in --line-strong; divider inset 16; pressed --fill. Use inside <Group list>.
 */
export function SettingsRow({ label, value, onClick, href, control, action, link, dot, hint, type = "button", className }: SettingsRowProps) {
  const id = useId();
  const cls = [
    "settings-row",
    action && "settings-row--action",
    link && "settings-row--link",
    control != null && "settings-row--control",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const text = (
    <span className="settings-row__text">
      <span className="settings-row__label" id={`${id}-l`}>
        {label}
      </span>
      {hint != null && <span className="settings-row__hint">{hint}</span>}
    </span>
  );
  const valueText = value != null && <span className="settings-row__value-text">{value}</span>;
  const trail = action ? (
    value != null ? (
      <span className="settings-row__value">
        {dot && <span className="settings-row__dot" aria-hidden="true" />}
        {valueText}
      </span>
    ) : null
  ) : (
    <span className="settings-row__value">
      {dot && <span className="settings-row__dot" aria-hidden="true" />}
      {valueText}
      <Icon name="chevron-right" size={18} className="settings-row__chevron" />
    </span>
  );
  let el: ReactNode;
  if (control != null) {
    el = (
      <div className={cls}>
        {text}
        <div className="settings-row__control">{typeof control === "function" ? control(`${id}-l`) : control}</div>
      </div>
    );
  } else if (href != null) {
    el = (
      <Link className={cls} href={href}>
        {text}
        {trail}
      </Link>
    );
  } else if (onClick != null || type === "submit") {
    el = (
      <button type={type} className={cls} onClick={onClick}>
        {text}
        {trail}
      </button>
    );
  } else {
    // static row (e.g. "E-mail · jana@…"): no chevron
    el = (
      <div className={cls}>
        {text}
        {value != null && <span className="settings-row__value">{valueText}</span>}
      </div>
    );
  }
  return <GroupItem className="settings-item">{el}</GroupItem>;
}
