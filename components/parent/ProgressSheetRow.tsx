"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition, type ReactNode } from "react";
import { showToast } from "@/components/ds/Toasts";
import { ApAlert, ApSheet } from "@/components/ios/Overlays";
import { ApCover } from "@/components/ios/Cover";
import { Chevron, Mark, type AreaKind } from "@/components/ios/ui";
import { deleteSessionAction } from "@/lib/parent/session-actions";

/**
 * A Pokrok record row: the picture, the title, the time (today, yesterday) or the day (older), a chevron. It opens
 * the record as a sheet whose body is rendered by the server and passed in as `children`: header, legend, the answers,
 * "Zopakovať rozhovor" and, in its own group, the red "Vymazať záznam" (an alert asks first, then the server action).
 * `preview` (non-production preview switch only) closes without calling the action.
 */
export function ProgressSheetRow({
  area,
  n,
  title,
  when,
  label,
  sessionId,
  repeatHref,
  header,
  lang,
  langBadge,
  preview,
  defaultOpen = false,
  children,
}: {
  area: AreaKind;
  /** exercise number: names the picture */
  n: number;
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
  /** "EN": the record was played in another language than the app's; shown before the time */
  langBadge?: string;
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
      <button type="button" className="ap-row ap-row--one" style={{ ["--inset" as string]: "76px" }} onClick={() => setOpen(true)} aria-label={label} aria-haspopup="dialog">
        <ApCover area={area} n={n} className="ap-cover--thumb" />
        <span className="ap-grow" lang={lang}>
          {title}
        </span>
        {langBadge && (
          <span className="ap-langbadge" aria-hidden="true">
            {langBadge}
          </span>
        )}
        <span className="ap-val ap-sub">{when}</span>
        <Chevron />
      </button>
      <ApSheet open={open} onClose={() => setOpen(false)} title={title} floatingClose>
        <div style={{ display: "flex", gap: 14, alignItems: "center", paddingRight: 44, paddingTop: 4 }}>
          <ApCover area={area} n={n} className="ap-cover--thumb ap-cover--thumb-l" />
          <div style={{ minWidth: 0 }}>
            <h3 className="ap-title2" lang={lang} aria-hidden="true">
              {title}
            </h3>
            <p className="ap-sub ap-sec">{header}</p>
          </div>
        </div>
        <div className="ap-sp-s" />
        {children}
        <p className="ap-gf ap-legend" aria-hidden="true">
          {(["strong", "partial", "needs"] as const).map((x) => (
            <span key={x}>
              <Mark tier={x} small />
              {t(`tier.${x}.short`)}
            </span>
          ))}
        </p>
        {repeatHref && (
          <Link href={repeatHref} className="ap-btn ap-btn--wide" style={{ marginTop: 20 }}>
            {tv("repeat")}
          </Link>
        )}
        <div className="ap-group" style={{ marginTop: 20 }}>
          <button type="button" className="ap-row ap-row--center ap-red" onClick={() => setConfirm(true)}>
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
