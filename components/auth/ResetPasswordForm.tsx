"use client";

import { useActionState, useRef, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { AuthField, FieldFoot, shake, SubmitButton, useFormError } from "@/components/ios/auth";
import { updatePasswordAction, type UpdatePasswordState } from "@/lib/auth/reset-actions";

export default function ResetPasswordForm() {
  const t = useTranslations("evAuth");
  const [state, action, pending] = useActionState<UpdatePasswordState, FormData>(updatePasswordAction, null);

  const { error, onInput, setClientError } = useFormError(state, state?.error ? t(`reset.errors.${state.error}`) : undefined);
  const groupRef = useRef<HTMLDivElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const password = passwordRef.current?.value ?? "";
    const confirm = confirmRef.current?.value ?? "";
    const bad = !password ? ["required", passwordRef] : password.length < 8 ? ["reset.errors.weak_password", passwordRef] : password !== confirm ? ["reset.errors.mismatch", confirmRef] : null;
    if (!bad) {
      setClientError(undefined);
      return;
    }
    e.preventDefault();
    setClientError(t(bad[0] === "required" ? "errors.required" : (bad[0] as "reset.errors.weak_password")));
    shake(groupRef.current);
    (bad[1] as typeof passwordRef).current?.focus();
  }

  return (
    <>
      <h1 className="ap-large ap-auth-title">
        {t("reset.title")}
      </h1>
      <div className="ap-sp-s" />
      <form action={action} onSubmit={onSubmit} onInput={onInput} noValidate>
        <div className="ap-group" ref={groupRef}>
          <AuthField ref={passwordRef} id="password" name="password" type="password" label={t("reset.password")} autoComplete="new-password" enterKeyHint="next" showLabel={t("login.showPassword")} hideLabel={t("login.hidePassword")} error={!!error} />
          <AuthField ref={confirmRef} id="confirm" name="confirm" type="password" label={t("reset.confirm")} autoComplete="new-password" enterKeyHint="go" showLabel={t("login.showPassword")} hideLabel={t("login.hidePassword")} error={!!error} />
        </div>
        {error ? <FieldFoot>{error}</FieldFoot> : <p className="ap-gf">{t("reset.passwordHint")}</p>}
        <div className="ap-sp-s" />
        <SubmitButton pending={pending} busyLabel={t("reset.saving")}>
          {t("reset.save")}
        </SubmitButton>
      </form>
    </>
  );
}
