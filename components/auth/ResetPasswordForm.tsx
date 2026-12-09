"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { AuthField, FieldFoot } from "@/components/ios/auth";
import { updatePasswordAction, type UpdatePasswordState } from "@/lib/auth/reset-actions";

export default function ResetPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<UpdatePasswordState, FormData>(updatePasswordAction, null);

  const error = state?.error ? t(`reset.errors.${state.error}`) : undefined;

  return (
    <>
      <h1 className="ap-large ap-auth-title" style={{ paddingTop: 14 }}>
        {t("reset.title")}
      </h1>
      <div className="ap-sp-s" />
      <form action={action}>
        <div className="ap-group">
          <AuthField id="password" name="password" type="password" label={t("reset.password")} placeholder={t("login.required")} autoComplete="new-password" minLength={8} required />
          <AuthField id="confirm" name="confirm" type="password" label={t("reset.confirm")} placeholder={t("login.required")} autoComplete="new-password" minLength={8} required />
        </div>
        {error ? <FieldFoot>{error}</FieldFoot> : <p className="ap-gf">{t("reset.passwordHint")}</p>}
        <div className="ap-sp-s" />
        <button type="submit" className="ap-btn" disabled={pending}>
          {pending ? t("reset.saving") : t("reset.save")}
        </button>
      </form>
    </>
  );
}
