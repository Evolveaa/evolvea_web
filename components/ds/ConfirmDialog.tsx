"use client";

import { useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { getPortalRoot } from "@/lib/ui/portal";
import { buttonClass } from "./Button";
import { useIsClient, useModal, usePresence } from "./useModal";

export interface ConfirmDialogProps {
  open: boolean;
  title: ReactNode;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** also called on Esc and scrim tap */
  onCancel: () => void;
  /**
   * Which action is the filled (primary) button, listed first (§6.26):
   * 'cancel' for exiting the player ("Pokračovať v cvičení" is primary),
   * 'confirm' (default) for delete / reset ("Vymazať", "Odstrániť").
   */
  primary?: "confirm" | "cancel";
  /** optional third, low-emphasis action under the two (e.g. "Zahodiť rozpracované") */
  extra?: { label: string; onClick: () => void };
  /** the confirm action is running (e.g. a server action): confirm shows aria-busy and ignores clicks */
  busy?: boolean;
}

const EXIT_MS = 180;

/**
 * DESIGN.md §6.26: centred alert dialog, width min(320, 100vw − 40), --raised,
 * radius 20, title 17/600, body --soft, stacked buttons (primary first).
 * role="alertdialog". Focus starts on the safe action (cancel). Esc / scrim = cancel.
 */
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel, primary = "confirm", extra, busy }: ConfirmDialogProps) {
  const client = useIsClient();
  const { mounted } = usePresence(open, EXIT_MS);
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  useModal({ open: open && mounted && client, onClose: onCancel, panelRef, initialFocusRef: cancelRef });
  if (!mounted || !client) return null;

  const confirmBtn = (
    <button
      key="c"
      type="button"
      className={buttonClass(primary === "confirm" ? "primary" : "secondary")}
      aria-busy={busy || undefined}
      onClick={busy ? undefined : onConfirm}
    >
      <span className="ds-btn__label">{confirmLabel}</span>
    </button>
  );
  const cancelBtn = (
    <button key="x" ref={cancelRef} type="button" className={buttonClass(primary === "cancel" ? "primary" : "secondary")} onClick={onCancel}>
      <span className="ds-btn__label">{cancelLabel}</span>
    </button>
  );
  return createPortal(
    <div className={["dialog-root", !open && "is-leaving"].filter(Boolean).join(" ")}>
      <div className="dialog-scrim" onClick={onCancel} aria-hidden="true" />
      <div
        ref={panelRef}
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={body != null ? `${id}-b` : undefined}
        tabIndex={-1}
      >
        <h2 id={`${id}-t`} className="dialog__title">
          {title}
        </h2>
        {body != null && (
          <div id={`${id}-b`} className="dialog__body">
            {body}
          </div>
        )}
        <div className="dialog__actions">
          {primary === "confirm" ? [confirmBtn, cancelBtn] : [cancelBtn, confirmBtn]}
          {extra && (
            <button type="button" className={buttonClass("text")} onClick={extra.onClick}>
              <span className="ds-btn__label">{extra.label}</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    getPortalRoot(),
  );
}
