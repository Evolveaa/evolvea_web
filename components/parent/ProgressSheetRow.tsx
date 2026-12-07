"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { ConfirmDialog, Sheet, showToast } from "@/components/ds";
import { AreaMark, V2Icon, type AreaOrDomain } from "@/components/v2";
import { deleteSessionAction } from "@/lib/parent/session-actions";

/**
 * A Pokrok history record (design v2): area tile, title, "day · minutes", chevron. Opens a sheet whose body is
 * rendered by the server and passed in as `children`; a record also offers "Vymazať záznam", a small muted text link at
 * the very bottom (confirm dialog, then the server action). `preview` (non-production preview switch only) closes without calling the action.
 */
export function ProgressSheetRow({
  area,
  title,
  meta,
  sheetTitle,
  label,
  sessionId,
  therapist,
  preview,
  lang,
  defaultOpen = false,
  children,
}: {
  area: AreaOrDomain;
  title: string;
  meta: string;
  sheetTitle: string;
  /** accessible name of the row button */
  label: string;
  /** the session to delete; omitted for rows that cannot be deleted */
  sessionId?: string;
  /** a therapist is connected: the confirm text says it disappears for them too */
  therapist?: boolean;
  preview?: boolean;
  lang?: string;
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
    if (!sessionId) return;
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
      } else {
        showToast(tv("deleteError"), { error: true });
      }
    });
  };

  return (
    <>
      <button type="button" className={`v2-pg-row a-${area}`} onClick={() => setOpen(true)} aria-label={label} aria-haspopup="dialog">
        <AreaMark area={area} size="s" />
        <span className="v2-pg-row__txt">
          <b lang={lang}>{title}</b>
          <span>{meta}</span>
        </span>
        <V2Icon name="chevR" size="s" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={<span lang={lang}>{sheetTitle}</span>}>
        <div className="v2-pg-sheet">
          {children}
          {sessionId && (
            <div className="v2-pg-sheet__foot">
              <button type="button" className="v2-pg-delete" onClick={() => setConfirm(true)}>
                {tv("delete")}
              </button>
            </div>
          )}
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirm}
        title={tv("deleteTitle")}
        body={therapist ? tv("deleteBodyTherapist") : tv("deleteBody")}
        confirmLabel={tv("deleteConfirm")}
        cancelLabel={t("common.cancel")}
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
        busy={pending}
      />
    </>
  );
}
