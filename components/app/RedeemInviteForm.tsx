"use client";

import { useActionState, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Note, showToast } from "@/components/ds";
import { CodeBoxes } from "@/components/v2/CodeBoxes";
import { codeComplete } from "@/lib/parent/code";
import { redeemInviteAction, type RedeemState } from "@/lib/parent/actions";

/**
 * The parent enters the code from their speech therapist (Design v2: the therapist is optional, so this is a
 * secondary path). `screen`: the code step of the onboarding (title and lead come from the host, the button is the
 * last element, `footer` sits under it); `sheet`: "Pridať ďalšie dieťa" in Profil / the child sheet. Both create a
 * child from the code with the existing server action (`redeemInviteAction` → `redeem_invite`). The 8 boxes are the
 * shared v2 CodeBoxes (the same as Profil → "Prepojiť s logopédom").
 */
export default function RedeemInviteForm({
  variant = "sheet",
  onLinked,
  footer,
  dry = false,
}: {
  variant?: "screen" | "sheet";
  /** called after a successful link (e.g. close the sheet, go home) */
  onLinked?: () => void;
  /** screen variant: rendered under the button (the "back" link) */
  footer?: ReactNode;
  /** non-production QA preview: the button links nothing, it only reports success */
  dry?: boolean;
}) {
  const t = useTranslations("evParent.redeem");
  const te = useTranslations("parent.redeem.errors");
  const [state, action, pending] = useActionState<RedeemState, FormData>(async (prev, formData) => {
    const result: RedeemState = dry ? { ok: true } : await redeemInviteAction(prev, formData);
    if (result?.ok) {
      showToast(t("linked"));
      onLinked?.();
    }
    return result;
  }, null);
  const [code, setCode] = useState("");
  const ready = codeComplete(code);

  const field = (
    <CodeBoxes
      label={t("codeLabel")}
      hint={t("codeHint")}
      error={state?.error ? te(state.error) : undefined}
      value={code}
      onChange={setCode}
    />
  );
  const button = (
    <Button type="submit" disabled={!ready} busy={pending}>
      {pending ? t("linking") : t("link")}
    </Button>
  );

  if (variant === "screen") {
    return (
      <form action={action} className="v2-onb__codeform">
        {field}
        <div className="v2-onb__foot">
          {button}
          {footer}
        </div>
      </form>
    );
  }
  return (
    <form action={action} className="pa-redeem-sheet">
      <p className="t-body t-soft">{t("lead")}</p>
      {field}
      <Note className="pa-redeem__note">
        <b className="pa-redeem__note-title">{t("noCodeTitle")}</b> {t("noCodeBody")}
      </Note>
      {button}
    </form>
  );
}
