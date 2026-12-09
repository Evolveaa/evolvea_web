"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { showToast } from "@/components/ds/Toasts";
import { ApAlert, ApSheet } from "@/components/ios/Overlays";
import { AreaSquare, Chevron, Mark, type AreaKind } from "@/components/ios/ui";
import { deleteSessionAction } from "@/lib/parent/session-actions";

/**
 * A Pokrok record row: the area square, the title, the time (today, yesterday) or the day (older), a chevron. It opens
 * the record as a sheet whose body is rendered by the server and passed in as `children`: header, legend, the answers,
 * "Zopakovať rozhovor" and, in its own group, the red "Vymazať záznam" (an alert asks first, then the server action).
 * `preview` (non-production preview switch only) closes without calling the action.
 */
export function ProgressSheetRow({
  area,
  title,
  when,
  label,
  sessionId,
  repeatHref,
  header,
  lang,
  preview,
  defaultOpen = false,
  children,
}: {
  area: AreaKind;
  title: string;
  /** trailing text of the row: "19:42", "Št", "28. 11." */
  when: string;
  /** accessible name of the row button */
  label: string;
  sessionId: string;
  repeatHref: string | null;
  /** "Dnes 19:42 · 12 min" */
  header: string;
  lang?: string;
  preview?: boolean;
  /** `?open=<slug>`: the sheet is open on arrival */
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const tv = useTranslations("evV2.progress.sheet");
  const t = useTranslations("ev");
  const [open, setOpen] = useState(defaultOpen);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  const remove = () => {
    start(async () => {
      if (preview) {
        setConfirm(false);
        setOpen(false);
        return;
      }
      const res = await deleteSessionAction(sessionId);
      setConfirm(false);
      if (res.ok) {
        setOpen(false);
        showToast(tv("deleted"));
      } else showToast(tv("deleteError"), { error: true });
    });
  };

  return (
    <>
      <button type="button" className="ap-row" style={{ ["--inset" as string]: "58px" }} onClick={() => setOpen(true)} aria-label={label} aria-haspopup="dialog">
        <AreaSquare area={area} size={30} />
        <span className="ap-grow" lang={lang}>
          {title}
        </span>
        <span className="ap-val ap-sub">{when}</span>
        <Chevron />
      </button>
      <ApSheet open={open} onClose={() => setOpen(false)} title={<span className="ap-vh">{title}</span>}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <AreaSquare area={area} size={44} />
          <div style={{ minWidth: 0 }}>
            <h3 className="ap-title2" lang={lang}>
              {title}
            </h3>
            <p className="ap-sub ap-sec">{header}</p>
          </div>
        </div>
        <div className="ap-legend" style={{ padding: "18px 4px 8px" }} aria-hidden="true">
          {(["strong", "partial", "needs"] as const).map((x) => (
            <span key={x}>
              <Mark tier={x} small />
              {t(`tier.${x}.short`)}
            </span>
          ))}
        </div>
        {children}
        {repeatHref && (
          <Link href={repeatHref} className="ap-btn ap-btn--wide" style={{ marginTop: 20 }}>
            {tv("repeat")}
          </Link>
        )}
        <div className="ap-group" style={{ marginTop: 20 }}>
          <button type="button" className="ap-row ap-red" style={{ justifyContent: "center" }} onClick={() => setConfirm(true)}>
            {tv("delete")}
          </button>
        </div>
      </ApSheet>
      <ApAlert
        variant="alert"
        open={confirm}
        title={tv("deleteTitle")}
        body={tv("deleteBody")}
        confirmLabel={tv("deleteConfirm")}
        cancelLabel={t("common.cancel")}
        destructive
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
        busy={pending}
      />
    </>
  );
}
