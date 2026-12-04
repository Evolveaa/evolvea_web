"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, Icon } from "@/components/ds";
import { resendConfirmationAction, type AuthState } from "@/lib/auth/actions";

/** Small standalone form that re-sends the confirmation e-mail (secondary button). */
export default function ResendButton({ email, className }: { email: string; className?: string }) {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<AuthState, FormData>(
    resendConfirmationAction,
    null,
  );

  return (
    <form action={action} className={className}>
      <input type="hidden" name="email" value={email} />
      {state?.error && <FieldError className="au-form-error">{t(`errors.${state.error}`)}</FieldError>}
      <Button type="submit" variant="secondary" busy={pending} className={state?.error ? "au-extra" : undefined}>
        {pending ? t("resend.sending") : t("resend.action")}
      </Button>
      <div className="au-live" role="status">
        {state?.resent && (
          <p className="au-status">
            <Icon name="check-circle" size={16} />
            <span>{t("resend.done")}</span>
          </p>
        )}
      </div>
    </form>
  );
}
