"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { FieldFoot } from "@/components/ios/auth";
import { resendConfirmationAction, type AuthState } from "@/lib/auth/actions";

/** Re-sends the confirmation e-mail (a plain text button, as under every iOS form). */
export default function ResendButton({ email }: { email: string }) {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<AuthState, FormData>(resendConfirmationAction, null);

  return (
    <form action={action}>
      <input type="hidden" name="email" value={email} />
      {state?.error && <FieldFoot>{t(`errors.${state.error}`)}</FieldFoot>}
      <button type="submit" className="ap-btn ap-btn--plain" disabled={pending}>
        {pending ? t("resend.sending") : t("resend.action")}
      </button>
      <div role="status">{state?.resent && <p className="ap-gf ap-center">{t("resend.done")}</p>}</div>
    </form>
  );
}
