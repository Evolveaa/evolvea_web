"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, TextField } from "@/components/ds";
import {
  updatePasswordAction,
  type UpdatePasswordState,
} from "@/lib/auth/reset-actions";

export default function ResetPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<UpdatePasswordState, FormData>(
    updatePasswordAction,
    null,
  );

  const passwordError = state?.error === "weak_password" ? t("reset.errors.weak_password") : undefined;
  const confirmError = state?.error === "mismatch" ? t("reset.errors.mismatch") : undefined;
  const formError =
    state?.error && state.error !== "weak_password" && state.error !== "mismatch"
      ? t(`reset.errors.${state.error}`)
      : undefined;

  return (
    <div className="au-card">
      <h1 className="t-large au-title">{t("reset.title")}</h1>
      <p className="t-body au-lead">{t("reset.lead")}</p>

      <form action={action} className="au-form">
        <TextField
          id="password"
          name="password"
          type="password"
          label={t("reset.password")}
          autoComplete="new-password"
          minLength={8}
          hint={t("reset.passwordHint")}
          error={passwordError}
          required
        />
        <TextField
          id="confirm"
          name="confirm"
          type="password"
          label={t("reset.confirm")}
          autoComplete="new-password"
          minLength={8}
          error={confirmError}
          required
        />
        {formError && <FieldError className="au-form-error">{formError}</FieldError>}
        <Button type="submit" busy={pending} className="au-submit au-submit--first">
          {pending ? t("reset.saving") : t("reset.save")}
        </Button>
      </form>
    </div>
  );
}
