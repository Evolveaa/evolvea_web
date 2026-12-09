"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { AppIcon, AuthField, FieldFoot } from "@/components/ios/auth";
import { loginAction, type AuthState } from "@/lib/auth/actions";
import ResendButton from "./ResendButton";

export default function LoginForm({
  next,
  calloutError,
  confirmNotice,
  signupOpen = false,
}: {
  next?: string;
  calloutError?: boolean;
  confirmNotice?: boolean;
  /** lib/signup.ts PARENT_SIGNUP_OPEN: open = "Zaregistrujte sa", closed = the waiting list */
  signupOpen?: boolean;
}) {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, null);

  // Wrong credentials sit under the group; every other failure is one more line there.
  const error = state?.error ? t(`errors.${state.error}`) : undefined;
  const pageNotice = !state ? (confirmNotice ? "confirm" : calloutError ? "callback" : null) : null;

  return (
    <>
      <div className="ap-auth-head">
        <AppIcon />
        <h1 className="ap-title1">{t("login.title")}</h1>
      </div>

      {pageNotice === "confirm" && (
        <div className="ap-notice" role="status">
          {t("login.confirmNotice")}
        </div>
      )}
      {pageNotice === "callback" && <FieldFoot>{t("errors.callback")}</FieldFoot>}

      <form action={action}>
        {next && <input type="hidden" name="next" value={next} />}
        <div className="ap-group">
          <AuthField id="email" name="email" type="email" label={t("login.email")} placeholder={t("login.emailHint")} autoComplete="email" defaultValue={state?.values?.email} required />
          <AuthField id="password" name="password" type="password" label={t("login.password")} placeholder={t("login.required")} autoComplete="current-password" error={!!error} required />
        </div>
        {error && <FieldFoot>{error}</FieldFoot>}
        <div className="ap-sp-s" />
        <button type="submit" className="ap-btn" disabled={pending}>
          {pending ? t("login.submitting") : t("login.submit")}
        </button>
      </form>
      <Link href="/forgot-password" className="ap-btn ap-btn--plain">
        {t("login.forgot")}
      </Link>

      {state?.error === "unconfirmed" && state.sentTo && <ResendButton email={state.sentTo} />}

      <p className="ap-auth-foot ap-auth-foot--signup ap-sub">
        {t("login.noAccount")}{" "}
        <Link href="/register">{signupOpen ? t("login.goRegister") : t("login.goWaitlist")}</Link>
      </p>
    </>
  );
}
