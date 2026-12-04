"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { BottomDock, Button, Note, TextField, showToast } from "@/components/ds";
import { redeemInviteAction, type RedeemState } from "@/lib/parent/actions";

const CODE_LEN = 8;
const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

/**
 * The parent enters the code from their therapist to link a child
 * (DESIGN-WEB §3.5). `screen`: first login, the button is docked; `sheet`:
 * "Pridať ďalšie dieťa" in Profil / the child sheet, the button is the last
 * element of the form. Same server action as before (`redeemInviteAction`).
 */
export default function RedeemInviteForm({
  variant = "sheet",
  onLinked,
}: {
  variant?: "screen" | "sheet";
  /** called after a successful link (e.g. close the sheet) */
  onLinked?: () => void;
}) {
  const t = useTranslations("evParent.redeem");
  const te = useTranslations("parent.redeem.errors");
  const [state, action, pending] = useActionState<RedeemState, FormData>(async (prev, formData) => {
    const result = await redeemInviteAction(prev, formData);
    if (result?.ok) {
      showToast(t("linked"));
      onLinked?.();
    }
    return result;
  }, null);
  const [code, setCode] = useState("");
  const ready = code.length >= CODE_LEN;

  const field = (
    <div className="pa-code">
      <TextField
        label={t("codeLabel")}
        name="code"
        variant="code"
        value={code}
        onChange={(e) => setCode(clean(e.target.value))}
        autoComplete="off"
        inputMode="text"
        maxLength={12}
        hint={t("codeHint")}
        error={state?.error ? te(state.error) : undefined}
        required
      />
      <span className="pa-code__ghost" aria-hidden="true">
        <span className="pa-code__typed">{code}</span>
        {"·".repeat(Math.max(0, CODE_LEN - code.length))}
      </span>
    </div>
  );
  const button = (
    <Button type="submit" disabled={!ready} busy={pending}>
      {pending ? t("linking") : t("link")}
    </Button>
  );
  const note = (
    <Note className="pa-redeem__note">
      <b className="pa-redeem__note-title">{t("noCodeTitle")}</b> {t("noCodeBody")}
    </Note>
  );

  if (variant === "screen") {
    return (
      <form action={action} className="pa-redeem__form">
        <div className="pa-redeem__content">
          <p className="wordmark" aria-hidden="true">
            Evolvea
          </p>
          <h1 className="t-large pa-redeem__title">{t("title")}</h1>
          <p className="pa-redeem__lead">{t("lead")}</p>
          {field}
          {note}
        </div>
        <BottomDock>{button}</BottomDock>
      </form>
    );
  }
  return (
    <form action={action} className="pa-redeem-sheet">
      <p className="t-body t-soft">{t("lead")}</p>
      {field}
      {note}
      {button}
    </form>
  );
}
