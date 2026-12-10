"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { showToast } from "@/components/ds/Toasts";
import { ApAlert } from "@/components/ios/Overlays";
import { External } from "@/components/ios/ui";
import { openExternal } from "@/lib/native/bridge";
import { CONTACT_EMAIL } from "@/lib/trust";

/**
 * "Napísať nám" / "Kontakt": not a bare mailto (an iPhone without a mail account dead-ends). An action sheet names the
 * address and offers to write an e-mail or copy the address (with a toast). `value` shows the address in the row.
 */
export function ContactRow({ label, value }: { label: string; value?: boolean }) {
  const t = useTranslations("evV2.trust");
  const te = useTranslations("ev");
  const [open, setOpen] = useState(false);
  const copy = async () => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      showToast(t("copied"));
    } catch {
      showToast(CONTACT_EMAIL);
    }
  };
  return (
    <>
      <button type="button" className="ap-row" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="ap-grow">{label}</span>
        {value && <span className="ap-val">{CONTACT_EMAIL}</span>}
        <External />
      </button>
      <ApAlert
        open={open}
        title={CONTACT_EMAIL}
        confirmLabel={t("writeEmail")}
        cancelLabel={te("common.cancel")}
        extra={{ label: t("copy"), onClick: copy, destructive: false }}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          openExternal(`mailto:${CONTACT_EMAIL}`);
        }}
      />
    </>
  );
}
