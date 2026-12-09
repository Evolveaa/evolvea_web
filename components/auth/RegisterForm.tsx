"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { AuthField, BackLink, FieldFoot } from "@/components/ios/auth";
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

  // Field-specific failures sit under the group, the rest too (one red line).
  const error = state?.error ? t(`errors.${state.error}`) : undefined;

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
        <form action={action} style={{ marginTop: 16 }}>
          <input type="hidden" name="role" value={role} />
          <div className="ap-group">
            <AuthField id="full_name" name="full_name" label={t("register.fullName")} autoComplete="name" maxLength={120} defaultValue={state?.values?.fullName} required />
            <AuthField id="email" name="email" type="email" label={t("register.email")} autoComplete="email" defaultValue={state?.values?.email} error={state?.error === "exists"} required />
            <AuthField id="password" name="password" type="password" label={t("register.password")} autoComplete="new-password" minLength={8} error={state?.error === "weak_password"} required />
          </div>
          {error ? <FieldFoot>{error}</FieldFoot> : <p className="ap-gf">{t("register.passwordHint")}</p>}
          <div className="ap-sp-s" />
          <div className="ap-group">
            <label className="ap-row ap-consent">
              <input type="checkbox" name="consent" required className="ap-tick" />
              <span>{t("register.consent")}</span>
            </label>
          </div>
          <div className="ap-sp-s" />
          <button type="submit" className="ap-btn" disabled={pending}>
            {pending ? t("register.submitting") : t("register.submit")}
          </button>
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
