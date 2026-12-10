"use client";

import Link from "next/link";
import { useActionState, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AuthField, BackLink, FieldFoot, shake, SubmitButton, useFormError } from "@/components/ios/auth";
import { registerAction, type AuthState } from "@/lib/auth/actions";
import ParentWaitlistPanel from "./ParentWaitlistPanel";
import ResendButton from "./ResendButton";

type Role = "parent" | "therapist";

/** `parentSignupOpen`: lib/signup.ts PARENT_SIGNUP_OPEN. Closed means parents join the waiting list instead. */
export default function RegisterForm({
  parentSignupOpen = true,
  therapistEnabled = false,
}: {
  parentSignupOpen?: boolean;
  /** lib/therapist.ts THERAPIST_ENABLED: off = parents only, no role picker */
  therapistEnabled?: boolean;
}) {
  const t = useTranslations("evAuth");
  const [role, setRole] = useState<Role>("parent");
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, null);
  const { error, onInput, setClientError } = useFormError(state, state?.error ? t(`errors.${state.error}`) : undefined);
  const groupRef = useRef<HTMLDivElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const [consentMissing, setConsentMissing] = useState(false);
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const f = e.currentTarget.elements;
    const val = (n: string) => (f.namedItem(n) as HTMLInputElement | null)?.value ?? "";
    const email = val("email").trim();
    const checks: [boolean, string, string][] = [
      [!val("full_name").trim(), "required", "full_name"],
      [!email || !email.includes("@"), "errors.emailInvalid", "email"],
      [val("password").length < 8, "errors.weak_password", "password"],
    ];
    const bad = checks.find((c) => c[0]);
    const noConsent = !consentRef.current?.checked;
    setConsentMissing(false);
    if (!bad && !noConsent) {
      setClientError(undefined);
      return;
    }
    e.preventDefault();
    if (bad) {
      setClientError(t(bad[1] === "required" ? "errors.required" : (bad[1] as "errors.emailInvalid")));
      shake(groupRef.current);
      (f.namedItem(bad[2]) as HTMLInputElement | null)?.focus();
    } else {
      setClientError(undefined);
      setConsentMissing(true);
      shake(consentRef.current?.closest(".ap-group") as HTMLElement | null);
      consentRef.current?.focus();
    }
  }
  const parentClosed = role === "parent" && !parentSignupOpen;

  if (state?.sentTo && !state.error) {
    return (
      <>
        <div className="ap-state-view" role="status">
          <span className="ap-disc">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5.5" width="18" height="13" rx="3" />
              <path d="M4 7.5l8 6 8-6" />
            </svg>
          </span>
          <h1 className="ap-title1">{t("register.sentTitle")}</h1>
          <p className="ap-sec">{t("register.sentLead", { value: state.sentTo })}</p>
        </div>
        <ResendButton email={state.sentTo} />
        <Link href="/login" className="ap-btn ap-btn--plain">
          {t("register.backToLogin")}
        </Link>
      </>
    );
  }

  return (
    <>
      <BackLink href="/login">{t("register.back")}</BackLink>
      <h1 className="ap-large ap-auth-title">{parentClosed ? t("register.waitTitle") : t("register.title")}</h1>

      {therapistEnabled && (
        <div className="ap-seg" role="radiogroup" aria-label={t("register.roleLabel")} style={{ margin: "8px 0 20px" }}>
          {(["parent", "therapist"] as const).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)}>
              {t(r === "parent" ? "register.roleParent" : "register.roleTherapist")}
            </button>
          ))}
        </div>
      )}

      {parentClosed ? (
        <>
          <p className="ap-auth-lead">{t("register.waitLead")}</p>
          <ParentWaitlistPanel />
        </>
      ) : (
        <form action={action} onSubmit={onSubmit} onInput={(e) => { onInput(); if (e.target === consentRef.current) setConsentMissing(false); }} noValidate style={{ marginTop: 16 }}>
          <input type="hidden" name="role" value={role} />
          <div className="ap-group" ref={groupRef}>
            <AuthField id="full_name" name="full_name" label={t("register.fullName")} autoComplete="name" autoCapitalize="words" enterKeyHint="next" maxLength={120} defaultValue={state?.values?.fullName} />
            <AuthField id="email" name="email" type="email" label={t("register.email")} autoComplete="email" inputMode="email" enterKeyHint="next" defaultValue={state?.values?.email} error={!!error} />
            <AuthField id="password" name="password" type="password" label={t("register.password")} autoComplete="new-password" enterKeyHint="go" showLabel={t("login.showPassword")} hideLabel={t("login.hidePassword")} error={!!error} />
          </div>
          {error ? <FieldFoot>{error}</FieldFoot> : <p className="ap-gf">{t("register.passwordHint")}</p>}
          <div className="ap-sp-s" />
          <div className="ap-group">
            <label className="ap-row ap-consent">
              <input ref={consentRef} type="checkbox" name="consent" className="ap-tick" aria-invalid={consentMissing || undefined} />
              <span>{t("register.consent")}</span>
            </label>
          </div>
          {consentMissing && <FieldFoot>{t("errors.consentRequired")}</FieldFoot>}
          <div className="ap-sp-s" />
          <SubmitButton pending={pending} busyLabel={t("register.submitting")}>
            {t("register.submit")}
          </SubmitButton>
        </form>
      )}

      {!parentClosed && (
        <p className="ap-auth-foot ap-sub">
          {t("register.haveAccount")} <Link href="/login">{t("register.goLogin")}</Link>
        </p>
      )}
    </>
  );
}
