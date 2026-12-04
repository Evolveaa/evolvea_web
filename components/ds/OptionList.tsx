"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "./Icon";

export interface Option<T> {
  value: T;
  label: ReactNode;
  /** optional `foot` --soft line under the label */
  hint?: ReactNode;
  /** lang attribute for the label (e.g. "English" inside the Slovak UI) */
  lang?: string;
}

export interface OptionListProps<T> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** accessible name of the list (e.g. the sheet title) */
  label?: string;
  labelledBy?: string;
  className?: string;
}

/**
 * Single-select list used inside sheets (age pill §6.9, settings §6.25).
 * One group; rows min-height 52; the selected row shows a 20px check in --accent.
 * role="listbox" with roving focus: ↑/↓/Home/End move, Enter/Space/click select.
 */
export function OptionList<T extends string | number | null>({ options, value, onChange, label, labelledBy, className }: OptionListProps<T>) {
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const onKey = (e: KeyboardEvent<HTMLLIElement>, i: number) => {
    let next = -1;
    if (e.key === "ArrowDown") next = Math.min(options.length - 1, i + 1);
    else if (e.key === "ArrowUp") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange(options[i].value);
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      refs.current[next]?.focus();
    }
  };
  return (
    <ul
      className={className ? `group group--dividers option-list ${className}` : "group group--dividers option-list"}
      role="listbox"
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <li
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="option"
            aria-selected={on}
            tabIndex={i === selectedIndex ? 0 : -1}
            className={on ? "option is-selected" : "option"}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="option__text">
              <span className="option__label" lang={o.lang}>
                {o.label}
              </span>
              {o.hint != null && <span className="option__hint">{o.hint}</span>}
            </span>
            {on && <Icon name="check" size={20} className="option__check" />}
          </li>
        );
      })}
    </ul>
  );
}
