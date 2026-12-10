"use client";

import { useActionState, useRef, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AuthField, BackLink, FieldFoot, shake, SubmitButton, useFormError } from "@/components/ios/auth";
import { requestPasswordResetAction, type ResetRequestState } from "@/lib/auth/reset-actions";

export default function ForgotPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(requestPasswordResetAction, null);

  const { error, onInput, setClientError } = useFormError(state, state?.error ? t(`forgot.errors.${state.error}`) : undefined);
  const groupRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const email = emailRef.current?.value.trim() ?? "";
    if (email.includes("@")) {
      setClientError(undefined);
      return;
    }
    e.preventDefault();
    setClientError(t(email ? "errors.emailInvalid" : "errors.required"));
    shake(groupRef.current);
    emailRef.current?.focus();
  }

  if (state?.sent) {
    return (
      <>
        <div className="ap-state-view" role="status">
          <span className="ap-disc">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5.5" width="18" height="13" rx="3" />
              <path d="M4 7.5l8 6 8-6" />
            </svg>
          </span>
          <h1 className="ap-title1">{t("forgot.sentTitle")}</h1>
          <p className="ap-sec">{t("forgot.sentNotice")}</p>
        </div>
        <form action={action}>
          <input type="hidden" name="email" value={state.values?.email ?? ""} />
          <SubmitButton className="ap-btn ap-btn--plain" pending={pending} busyLabel={t("forgot.sending")}>
            {t("forgot.sendAgain")}
          </SubmitButton>
        </form>
      </>
    );
  }

  return (
    <>
      <BackLink href="/login">{t("forgot.back")}</BackLink>
      <h1 className="ap-large ap-auth-title">{t("forgot.title")}</h1>
      <p className="ap-auth-lead">{t("forgot.lead")}</p>

      <form action={action} onSubmit={onSubmit} onInput={onInput} noValidate>
        <div className="ap-group" ref={groupRef}>
          <AuthField ref={emailRef} id="email" name="email" type="email" label={t("forgot.email")} autoComplete="email" inputMode="email" enterKeyHint="send" defaultValue={state?.values?.email} error={!!error} />
        </div>
        <div className="ap-errslot">{error && <FieldFoot>{error}</FieldFoot>}</div>
        <SubmitButton pending={pending} busyLabel={t("forgot.sending")}>
          {t("forgot.send")}
        </SubmitButton>
      </form>
    </>
  );
}
