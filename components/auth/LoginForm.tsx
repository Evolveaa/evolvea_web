"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, TextField } from "@/components/ds";
import { loginAction, type AuthState } from "@/lib/auth/actions";
import ResendButton from "./ResendButton";

export default function LoginForm({
  next,
  calloutError,
  confirmNotice,
}: {
  next?: string;
  calloutError?: boolean;
  confirmNotice?: boolean;
}) {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, null);

  // Wrong credentials sit under the password field (DESIGN-WEB §3.6);
  // every other failure is one form-level line above the button.
  const passwordError = state?.error === "invalid" ? t("errors.invalid") : undefined;
  const formError = state?.error && state.error !== "invalid" ? t(`errors.${state.error}`) : undefined;
  const pageNotice = !state ? (confirmNotice ? "confirm" : calloutError ? "callback" : null) : null;

  return (
    <div className="au-card">
      <h1 className="t-large au-title">{t("login.title")}</h1>
      <p className="t-body au-lead">{t("login.lead")}</p>

      <form action={action} className="au-form">
        {pageNotice === "confirm" && (
          <div className="note au-notice" role="status">
            {t("login.confirmNotice")}
          </div>
        )}
        {pageNotice === "callback" && <FieldError className="au-notice">{t("errors.callback")}</FieldError>}

        {next && <input type="hidden" name="next" value={next} />}
        <TextField
          id="email"
          name="email"
          type="email"
          label={t("login.email")}
          autoComplete="email"
          defaultValue={state?.values?.email}
          required
        />
        <TextField
          id="password"
          name="password"
          type="password"
          label={t("login.password")}
          autoComplete="current-password"
          error={passwordError}
          required
        />
        <div className="au-forgot">
          <Button variant="text" href="/forgot-password">
            {t("login.forgot")}
          </Button>
        </div>

        {formError && <FieldError className="au-form-error">{formError}</FieldError>}
        <Button type="submit" busy={pending} className="au-submit">
          {pending ? t("login.submitting") : t("login.submit")}
        </Button>
      </form>

      {state?.error === "unconfirmed" && state.sentTo && <ResendButton email={state.sentTo} className="au-extra" />}

      <p className="t-body au-alt au-alt--signup">
        {t("login.noAccount")}{" "}
        <Link href="/register" className="au-link">
          {t("login.goRegister")}
        </Link>
      </p>
    </div>
  );
}
