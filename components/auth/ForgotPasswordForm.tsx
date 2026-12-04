"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, Icon, TextField } from "@/components/ds";
import {
  requestPasswordResetAction,
  type ResetRequestState,
} from "@/lib/auth/reset-actions";

export default function ForgotPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(
    requestPasswordResetAction,
    null,
  );
  const sent = !!state?.sent;

  return (
    <div className="au-card">
      <Button variant="text" href="/login" icon="chevron-left" className="au-back">
        {t("forgot.back")}
      </Button>
      <h1 className="t-large au-title au-title--after-back">{t("forgot.title")}</h1>
      <p className="t-body au-lead">{t("forgot.lead")}</p>

      <form action={action} className="au-form">
        <TextField
          id="email"
          name="email"
          type="email"
          label={t("forgot.email")}
          autoComplete="email"
          defaultValue={state?.values?.email}
          required
        />
        {state?.error && <FieldError className="au-form-error">{t(`forgot.errors.${state.error}`)}</FieldError>}
        <Button
          type="submit"
          variant={sent ? "secondary" : "primary"}
          busy={pending}
          className="au-submit au-submit--first"
        >
          {pending ? t("forgot.sending") : sent ? t("forgot.sendAgain") : t("forgot.send")}
        </Button>
      </form>

      <div className="au-live" role="status">
        {sent && (
          <div className="note au-note">
            <Icon name="mail" size={20} />
            <p>{t("forgot.sentNotice")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
