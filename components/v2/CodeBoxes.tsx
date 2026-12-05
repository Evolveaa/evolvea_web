"use client";

import { useId, useState, type ReactNode, type RefObject } from "react";
import { CODE_LEN, cleanCode } from "@/lib/parent/code";
import { V2Icon } from "./V2Icon";

/**
 * The speech therapist's 8-character code as 8 boxes in two groups of four (onboarding "Mám kód od logopéda" and
 * Profil "Prepojiť s logopédom" use this one component). One real <input> sits transparently over the boxes, so
 * typing, pasting (spaces and dashes are dropped), autofill, the on-screen keyboard and screen readers all behave
 * like a plain text field; the boxes only show what was typed, the current one with the accent ring.
 * Below: the hint, or the error with an icon (role="alert"; the boxes get the danger ring, colour is never the only
 * signal).
 */
export function CodeBoxes({
  label,
  hint,
  error,
  value,
  onChange,
  disabled,
  inputRef,
  name = "code",
}: {
  label: ReactNode;
  hint?: ReactNode;
  /** the error message; also paints the boxes */
  error?: ReactNode;
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  /** the input, so a sheet can start focus there */
  inputRef?: RefObject<HTMLInputElement | null>;
  name?: string;
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const msgId = `${id}-msg`;
  const row = ["v2-code__row", error && "v2-code__row--err", disabled && "v2-code__row--off"].filter(Boolean).join(" ");
  return (
    <div className="v2-code">
      <label htmlFor={id} className="v2-code__label">
        {label}
      </label>
      <div className={row}>
        {Array.from({ length: CODE_LEN }, (_, i) => (
          <span
            key={i}
            className={["v2-code__box", value[i] && "v2-code__box--on", focused && i === Math.min(value.length, CODE_LEN - 1) && "v2-code__box--cur"]
              .filter(Boolean)
              .join(" ")}
            aria-hidden="true"
          >
            {value[i] ?? ""}
          </span>
        ))}
        <input
          id={id}
          ref={inputRef}
          name={name}
          className="v2-code__input"
          value={value}
          onChange={(e) => onChange(cleanCode(e.target.value))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          maxLength={CODE_LEN + 4}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          enterKeyHint="done"
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? msgId : undefined}
          required
        />
      </div>
      {(error || hint) && (
        <p id={msgId} className={error ? "v2-code__msg v2-code__msg--err" : "v2-code__msg"} role={error ? "alert" : undefined}>
          {error ? (
            <>
              <V2Icon name="info" size="s" />
              <span>{error}</span>
            </>
          ) : (
            hint
          )}
        </p>
      )}
    </div>
  );
}
