"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { Tier } from "@/lib/conversation/types";
import { V2TierGlyph } from "./Tier";

export interface SegmentedOption<V extends string = string> {
  value: V;
  /** the full visible label (also the accessible name; the glyph is decorative) */
  label: ReactNode;
  /** tier glyph above the label (the player's answer control) */
  glyph?: Tier;
}

export interface SegmentedProps<V extends string = string> {
  options: readonly SegmentedOption<V>[];
  /** selected value, or null while nothing is chosen yet */
  value: V | null;
  onChange: (value: V) => void;
  /** accessible name of the group ("Odpoveď dieťaťa") */
  label: string;
  /**
   * tier = 3 equal segments, glyph above the label, min height 58, neutral when selected (card fill + ring, never
   * tinted by tier). compact = an inline control for a settings row (Vzhľad, Veľkosť textu).
   */
  variant?: "tier" | "compact";
  className?: string;
  disabled?: boolean;
}

/**
 * Segmented radio group (SPEC §4 Player, §8): `role="radiogroup"`, each option `role="radio"` with its full label,
 * roving tabindex and arrow keys. Selected = card fill + `--sh-1` + 1.5 px `--ink-3` ring + weight 600.
 * Tier labels may wrap to two lines at ×1.15 text size.
 */
export function Segmented<V extends string = string>({ options, value, onChange, label, variant = "tier", className, disabled }: SegmentedProps<V>) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = options.findIndex((o) => o.value === value);
  const focusable = selected >= 0 ? selected : 0;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = options.length;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(options[next].value);
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={[variant === "tier" ? "v2-seg" : "v2-mseg", className].filter(Boolean).join(" ")}
      style={variant === "tier" ? ({ "--seg-n": options.length } as React.CSSProperties) : undefined}
    >
      {options.map((o, i) => (
        <button
          key={o.value}
          id={`${id}-${i}`}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={i === focusable ? 0 : -1}
          disabled={disabled}
          className="v2-seg__opt"
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.glyph && <V2TierGlyph tier={o.glyph} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
