"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, SelectField, TextField } from "@/components/ds";
import { createInviteAction, type InviteState } from "@/lib/therapist/actions";

/** Copies `text`; the label swaps to the confirmation for a moment ("Skopírované"). */
export function CopyButton({ text, label, copied }: { text: string; label: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="secondary"
      size="xs"
      icon="copy"
      block={false}
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* clipboard unavailable */
        }
      }}
    >
      {done ? copied : label}
    </Button>
  );
}

export default function InviteForm() {
  const t = useTranslations("therapist.invites");
  const tt = useTranslations("evTherapist.invites");
  const [state, action, pending] = useActionState<InviteState, FormData>(createInviteAction, null);
  // lets the therapist mint several codes in a row without a page reload
  const [dismissedCode, setDismissedCode] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 13 }, (_, i) => currentYear - 3 - i);

  if (state?.code && state.code !== dismissedCode) {
    return (
      <section className="group tp-form-card" role="status" aria-labelledby="inv-created">
        <h2 id="inv-created" className="t-headline">
          {t("createdTitle")}
        </h2>
        <p className="t-body t-soft">{t("createdLead")}</p>
        <p className="tp-code" aria-label={state.code}>
          {state.code}
        </p>
        <div className="tp-actions tp-actions--center">
          <CopyButton text={state.code} label={t("copy")} copied={tt("copied")} />
          <Button
            variant="secondary"
            size="xs"
            icon="mail"
            block={false}
            href={`mailto:?subject=${encodeURIComponent(t("mailSubject"))}&body=${encodeURIComponent(t("mailBody", { code: state.code }))}`}
          >
            {t("sendByMail")}
          </Button>
        </div>
        <p className="t-foot t-soft t-center">{t("createdHint")}</p>
        <Button variant="secondary" size="compact" icon="plus" onClick={() => setDismissedCode(state.code ?? null)}>
          {t("createAnother")}
        </Button>
      </section>
    );
  }

  return (
    <form action={action} className="group tp-form-card" aria-labelledby="inv-form">
      <h2 id="inv-form" className="t-headline">
        {t("formTitle")}
      </h2>
      <p className="t-body t-soft">{t("formLead")}</p>

      {state?.error && <FieldError>{t(`errors.${state.error}`)}</FieldError>}

      <TextField label={t("childName")} name="child_first_name" maxLength={60} required hint={t("childNameHint")} autoComplete="off" />
      <SelectField label={t("birthYear")} name="child_birth_year" defaultValue="">
        <option value="">{t("birthYearUnset")}</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </SelectField>
      <TextField label={t("note")} name="note" maxLength={500} optional placeholder={t("notePlaceholder")} autoComplete="off" />

      <Button type="submit" size="compact" block busy={pending}>
        {pending ? t("creating") : t("create")}
      </Button>
    </form>
  );
}
