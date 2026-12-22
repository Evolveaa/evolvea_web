"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { AppIcon, AuthField, FieldFoot, shake, SubmitButton, useFormError } from "@/components/ios/auth";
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

  // Wrong credentials sit under the group; every other failure is one more line there. Typing again clears it.
  const { error, onInput, setClientError } = useFormError(state, state?.error ? t(`errors.${state.error}`) : undefined);
  const groupRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  // A failed sign-in: the (cleared) password gets focus back and the group gives a short "no" shake.
  useEffect(() => {
    if (!state?.error) return;
    passwordRef.current?.focus();
    shake(groupRef.current);
  }, [state]);

  // Checked here first, so a missing field never shows the browser's own (English) bubble.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const email = emailRef.current?.value.trim() ?? "";
    const password = passwordRef.current?.value ?? "";
    const bad = !email || !email.includes("@") ? "email" : !password ? "password" : null;
    if (!bad) {
      setClientError(undefined);
      return;
    }
    e.preventDefault();
    setClientError(t(bad === "email" ? "errors.emailInvalid" : "errors.required"));
    shake(groupRef.current);
    (bad === "email" ? emailRef : passwordRef).current?.focus();
  }
  function onEmailKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    passwordRef.current?.focus();
  }
  const pageNotice = !state ? (confirmNotice ? "confirm" : calloutError ? "callback" : null) : null;

  return (
    <>
      <div className="ap-auth-head">
        <AppIcon />
        <h1 className="ap-title1">{t("login.title")}</h1>
        <p className="ap-body ap-sec">{t("login.lead")}</p>
      </div>

      {pageNotice === "confirm" && (
        <div className="ap-notice" role="status">
          {t("login.confirmNotice")}
        </div>
      )}
      {pageNotice === "callback" && <FieldFoot>{t("errors.callback")}</FieldFoot>}

      <form action={action} onSubmit={onSubmit} onInput={onInput} noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <div className="ap-group" ref={groupRef}>
          <AuthField ref={emailRef} onKeyDown={onEmailKey} id="email" name="email" type="email" label={t("login.email")} autoComplete="email" inputMode="email" enterKeyHint="next" defaultValue={state?.values?.email} error={!!error} />
          <AuthField ref={passwordRef} id="password" name="password" type="password" label={t("login.password")} autoComplete="current-password" enterKeyHint="go" error={!!error} showLabel={t("login.showPassword")} hideLabel={t("login.hidePassword")} />
        </div>
        <div className="ap-errslot">{error && <FieldFoot>{error}</FieldFoot>}</div>
        <SubmitButton pending={pending} busyLabel={t("login.submitting")}>
          {t("login.submit")}
        </SubmitButton>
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
