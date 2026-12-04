"use client";

import { useId, type ReactNode } from "react";
import { Icon } from "@/components/ds";

/**
 * Filter pill (DESIGN-WEB §5.7): a native <select> drawn as a pill —
 * "Oblasť" (soft) + the current choice + a chevron. Native, so it is
 * keyboard- and screen-reader-accessible and opens the platform picker on phones.
 */
export default function PillSelect({
  label,
  value,
  onChange,
  children,
  active,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  /** a non-default choice is set (the pill gets the 1.5px accent ring) */
  active?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <label className={["tp-pill", active && "is-set", className].filter(Boolean).join(" ")} htmlFor={id}>
      <span className="tp-pill__k">{label}</span>
      <select id={id} className="tp-pill__select" value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <Icon name="chevron-down" size={16} className="tp-pill__chev" />
    </label>
  );
}
