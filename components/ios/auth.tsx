"use client";

import Image from "next/image";
import Link from "next/link";
import { forwardRef, useCallback, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Ic, Spinner } from "./ui";

/** The Evolvea app icon (the same artwork as the iOS/Android icon), 76 pt, radius 18. */
export function AppIcon({ size = 76 }: { size?: number }) {
  return <Image src="/apple-touch-icon.png" alt="" width={size} height={size} priority className="ap-appicon" style={{ width: size, height: size, borderRadius: Math.round(size * 0.237) }} />;
}

/**
 * One cell of an inset group, the Apple ID sheet pattern: the field fills the whole cell and says what it is in its
 * placeholder (the label stays for screen readers). Passwords get a show/hide eye; tapping it keeps the
 * focus (and the keyboard) in the field.
 */
export const AuthField = forwardRef<HTMLInputElement, { label: string; error?: boolean; showLabel?: string; hideLabel?: string } & InputHTMLAttributes<HTMLInputElement>>(
  function AuthField({ label, error, showLabel, hideLabel, placeholder, type, ...input }, ref) {
    const [shown, setShown] = useState(false);
    const secret = type === "password";
    return (
      <label className="ap-field">
        <span id={`${input.id}-l`} className="ap-vh">{label}</span>
        <input {...input} ref={ref} aria-labelledby={`${input.id}-l`} type={secret && shown ? "text" : type} placeholder={placeholder ?? label} aria-invalid={error || undefined} autoCapitalize={input.autoCapitalize ?? "none"} spellCheck={input.spellCheck ?? false} />
        {secret && (
          <button type="button" className="ap-eye" onMouseDown={(e) => e.preventDefault()} aria-label={shown ? hideLabel : showLabel} aria-pressed={shown} onClick={() => setShown((v) => !v)}>
            {shown ? <Ic.eyeOff /> : <Ic.eye />}
          </button>
        )}
      </label>
    );
  },
);

/** Primary submit button: while the action runs the label is replaced by an activity indicator (it keeps the accent fill, so it reads as working, not as unavailable). */
export function SubmitButton({ pending, children, busyLabel, className = "ap-btn" }: { pending: boolean; children: ReactNode; busyLabel: string; className?: string }) {
  return (
    <button type="submit" className={className} aria-busy={pending || undefined} disabled={pending}>
      {pending ? <Spinner label={busyLabel} /> : children}
    </button>
  );
}

/** Short "no" shake on an element (remove, reflow, add so it restarts every time). */
export function shake(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("ap-shake");
  void el.offsetWidth;
  el.classList.add("ap-shake");
}

/**
 * The one error line of an auth form. A server error is shown until the parent starts typing again (then it would look
 * stale); a client-side error (checked before anything is sent) is shown the same way and cleared on the next input.
 */
export function useFormError(state: unknown, serverError: string | undefined) {
  const [dismissedFor, setDismissedFor] = useState<unknown>(undefined);
  const [client, setClient] = useState<string | undefined>();
  const error = client ?? (dismissedFor === state ? undefined : serverError);
  const onInput = useCallback(() => {
    setDismissedFor(state);
    setClient(undefined);
  }, [state]);
  return { error, onInput, setClientError: setClient };
}

/** Red 13 pt line under a group. */
export function FieldFoot({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} className="ap-gf ap-field-err" role="alert">
      {children}
    </p>
  );
}

/** Back link in the nav bar: a chevron and the name of the screen it returns to. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="ap-nav ap-auth-back">
      <Link href={href} className="ap-back">
        <Ic.chevL />
        {children}
      </Link>
    </div>
  );
}
