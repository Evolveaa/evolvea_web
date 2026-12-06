"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Checkbox, EmptyState, FieldError, RadioCards, TextField } from "@/components/ds";
import { registerAction, type AuthState } from "@/lib/auth/actions";
import ParentWaitlistPanel from "./ParentWaitlistPanel";
import ResendButton from "./ResendButton";

type Role = "parent" | "therapist";

/** `parentSignupOpen`: lib/signup.ts PARENT_SIGNUP_OPEN — closed means parents join the waiting list instead. */
export default function RegisterForm({
  parentSignupOpen = true,
  therapistEnabled = false,
}: {
  parentSignupOpen?: boolean;
  /** lib/therapist.ts THERAPIST_ENABLED: off = parents only, no role picker */
  therapistEnabled?: boolean;
}) {
  const t = useTranslations("evAuth");
  const [role, setRole] = useState<Role>("parent");
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, null);
  const parentClosed = role === "parent" && !parentSignupOpen;

  if (state?.sentTo && !state.error) {
    return (
      <div className="au-card">
        <EmptyState
          level={1}
          icon="mail"
          className="au-empty"
          title={t("register.sentTitle")}
          body={t("register.sentLead", { value: state.sentTo })}
        >
          <div className="au-empty__actions" role="status">
            <ResendButton email={state.sentTo} />
            <Button variant="text" href="/login" block className="au-extra">
              {t("register.backToLogin")}
            </Button>
          </div>
        </EmptyState>
      </div>
    );
  }

  // Field-specific failures sit under their field, the rest above the button (DESIGN-WEB §2.8).
  const emailError = state?.error === "exists" ? t("errors.exists") : undefined;
  const passwordError = state?.error === "weak_password" ? t("errors.weak_password") : undefined;
  const formError =
    state?.error && state.error !== "exists" && state.error !== "weak_password"
      ? t(`errors.${state.error}`)
      : undefined;

  return (
    <div className="au-card">
      <h1 className="t-large au-title au-title--compact">{t("register.title")}</h1>
      {therapistEnabled && <p className="t-body au-lead">{t("register.lead")}</p>}

      <form action={action} className="au-form au-form--roles">
        {therapistEnabled ? (
          <RadioCards<Role>
            name="role"
            legend={t("register.roleLabel")}
            value={role}
            onChange={setRole}
            options={[
              { value: "parent", label: t("register.roleParent"), hint: t("register.roleParentHint") },
              { value: "therapist", label: t("register.roleTherapist"), hint: t("register.roleTherapistHint") },
            ]}
          />
        ) : (
          <input type="hidden" name="role" value="parent" />
        )}

        {parentClosed ? (
          <ParentWaitlistPanel therapistNote={therapistEnabled} />
        ) : (
          <>
            <div className="au-fields">
              <TextField
                id="full_name"
                name="full_name"
                label={t("register.fullName")}
                autoComplete="name"
                maxLength={120}
                defaultValue={state?.values?.fullName}
                required
              />
              <TextField
                id="email"
                name="email"
                type="email"
                label={t("register.email")}
                autoComplete="email"
                defaultValue={state?.values?.email}
                error={emailError}
                required
              />
              <TextField
                id="password"
                name="password"
                type="password"
                label={t("register.password")}
                autoComplete="new-password"
                minLength={8}
                hint={t("register.passwordHint")}
                error={passwordError}
                required
              />
            </div>

            <Checkbox name="consent" required className="au-consent">
              {t("register.consent")}
            </Checkbox>

            {formError && <FieldError className="au-form-error">{formError}</FieldError>}
            <Button type="submit" busy={pending} className="au-submit au-submit--spaced">
              {pending ? t("register.submitting") : t("register.submit")}
            </Button>
          </>
        )}
      </form>

      <p className="t-body au-alt">
        {t("register.haveAccount")}{" "}
        <Link href="/login" className="au-link">
          {t("register.goLogin")}
        </Link>
      </p>
    </div>
  );
}
