"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { AuthField, BackLink, FieldFoot } from "@/components/ios/auth";
import { requestPasswordResetAction, type ResetRequestState } from "@/lib/auth/reset-actions";

export default function ForgotPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(requestPasswordResetAction, null);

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
          <button type="submit" className="ap-btn ap-btn--plain" disabled={pending}>
            {pending ? t("forgot.sending") : t("forgot.sendAgain")}
          </button>
        </form>
      </>
    );
  }

  return (
    <>
      <BackLink href="/login">{t("forgot.back")}</BackLink>
      <h1 className="ap-large ap-auth-title">{t("forgot.title")}</h1>
      <p className="ap-auth-lead">{t("forgot.lead")}</p>

      <form action={action}>
        <div className="ap-group">
          <AuthField id="email" name="email" type="email" label={t("forgot.email")} placeholder={t("login.emailHint")} autoComplete="email" defaultValue={state?.values?.email} error={!!state?.error} required />
        </div>
        {state?.error && <FieldFoot>{t(`forgot.errors.${state.error}`)}</FieldFoot>}
        <div className="ap-sp-s" />
        <button type="submit" className="ap-btn" disabled={pending}>
          {pending ? t("forgot.sending") : t("forgot.send")}
        </button>
      </form>
    </>
  );
}
