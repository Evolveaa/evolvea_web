"use client";

import { useTranslations } from "next-intl";
import { useCallback, useId, useRef, type PointerEvent as ReactPointerEvent, type ReactNode, type UIEvent } from "react";
import { createPortal } from "react-dom";
import { useIsClient, useModal, usePresence } from "@/components/ds/useModal";
import { getPortalRoot } from "@/lib/ui/portal";
import { Ic } from "./ui";

/* =========================================================================================================
   Sheet and alerts in the iOS look (styles/ios.css). Behaviour (focus trap, Esc, inert page, scroll lock) is the
   design system's useModal; only the markup is new.
   ========================================================================================================= */

/** Portalled content sits outside the app root when the player runs inside a design-system root (therapist preview): it brings its own tokens. */
const wrap = (node: ReactNode) => createPortal(<div className="ap ap-portal">{node}</div>, getPortalRoot());

const EXIT_MS = 200;
const DISMISS_PX = 80;

export interface ApSheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** no title row: the close circle floats top right and the body starts right under the grabber (the body brings its own heading) */
  floatingClose?: boolean;
}

/** A real, draggable bottom sheet (child switcher, record, forms): grabber, title, close circle, scrolling body. */
export function ApSheet({ open, onClose, title, children, footer, className, floatingClose }: ApSheetProps) {
  const t = useTranslations("ev");
  const client = useIsClient();
  const { mounted } = usePresence(open, EXIT_MS);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModal({ open: open && mounted && client, onClose, panelRef, initialFocusRef: panelRef });

  const drag = useRef<{ y: number; dy: number; id: number } | null>(null);
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    panelRef.current?.classList.add("is-dragging");
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !panelRef.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    panelRef.current.style.transform = `translateY(${d.dy}px)`;
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const panel = panelRef.current;
    if (panel) {
      panel.classList.remove("is-dragging");
      /* closing: the exit animation starts from where the finger let go (--drag); otherwise it springs back */
      if (d.dy > DISMISS_PX) panel.style.setProperty("--drag", `${d.dy}px`);
      else panel.style.transform = "";
    }
    if (d.dy > DISMISS_PX) onClose();
  };
  const bodyRef = useCallback((el: HTMLDivElement | null) => {
    if (el) el.scrollTop = 0;
  }, []);
  /* once the body scrolls, the grabber/title band gets a hairline so lines are not cut off against nothing */
  const onBodyScroll = (e: UIEvent<HTMLDivElement>) => {
    const on = e.currentTarget.scrollTop > 2;
    const p = panelRef.current;
    if (p && (p.dataset.scrolled === "true") !== on) p.dataset.scrolled = String(on);
  };

  if (!mounted || !client) return null;
  return wrap(
    <>
      <div className={open ? "ap-scrim" : "ap-scrim is-leaving"} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={["ap-sheet", floatingClose && "ap-sheet--float", !open && "is-leaving", className].filter(Boolean).join(" ")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        <div className="ap-sheet__handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="ap-sheet__grab" aria-hidden="true" />
          {floatingClose ? (
            <>
              <span id={titleId} className="ap-vh">
                {title}
              </span>
              <button type="button" className="ap-circle" aria-label={t("common.close")} onClick={onClose}>
                <Ic.x size={13} />
              </button>
            </>
          ) : (
            <div className="ap-sheet__bar">
              <h2 id={titleId} className="ap-sheet__title">
                {title}
              </h2>
              <button type="button" className="ap-circle" aria-label={t("common.close")} onClick={onClose}>
                <Ic.x size={13} />
              </button>
            </div>
          )}
        </div>
        <div ref={bodyRef} className="ap-sheet__body" onScroll={onBodyScroll}>
          {children}
        </div>
        {footer != null && <div className="ap-sheet__foot">{footer}</div>}
      </div>
    </>,
  );
}

export interface ApAlertProps {
  open: boolean;
  title: ReactNode;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** also called on Esc and a tap on the scrim */
  onCancel: () => void;
  /** `sheet` (default) = iOS action sheet at the bottom, `alert` = small centred alert */
  variant?: "sheet" | "alert";
  /** the confirm action is red (a deletion) */
  destructive?: boolean;
  /** bold, accent confirm in an alert ("Zrušiť" is then the plain one) */
  extra?: { label: string; onClick: () => void; destructive?: boolean };
  busy?: boolean;
}

/**
 * Action sheet (default) or alert. Cancel is the safe action: it gets the focus and, on the action sheet, the
 * separate white button at the bottom. Props mirror the old ConfirmDialog.
 */
export function ApAlert({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel, variant = "sheet", destructive, extra, busy }: ApAlertProps) {
  const client = useIsClient();
  const { mounted } = usePresence(open, EXIT_MS);
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  useModal({ open: open && mounted && client, onClose: onCancel, panelRef, initialFocusRef: cancelRef });
  if (!mounted || !client) return null;
  const leaving = open ? "" : " is-leaving";

  const confirmBtn = (cls: string) => (
    <button key="c" type="button" className={cls} aria-busy={busy || undefined} onClick={busy ? undefined : onConfirm}>
      {busy ? <span className="ap-spin" role="status" aria-label={confirmLabel} /> : confirmLabel}
    </button>
  );
  const extraBtn = (cls: string) =>
    extra && (
      <button key="e" type="button" className={cls} onClick={extra.onClick}>
        {extra.label}
      </button>
    );

  return wrap(
    <>
      <div className={`${variant === "sheet" ? "ap-scrim" : "ap-scrim ap-scrim--alert"} ap-scrim--over${leaving}`} onClick={onCancel} aria-hidden="true" />
      {variant === "sheet" ? (
        <div ref={panelRef} className={`ap-actions${leaving}`} role="alertdialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={body != null ? `${id}-b` : undefined} tabIndex={-1}>
          <div className="ap-actions__grp">
            <div className="ap-actions__head">
              <b id={`${id}-t`}>{title}</b>
              {body != null && <span id={`${id}-b`}>{body}</span>}
            </div>
            {confirmBtn(`ap-actions__a${destructive ? " ap-actions__a--red" : ""}`)}
            {extraBtn(`ap-actions__a${extra?.destructive === false ? "" : " ap-actions__a--red"}`)}
          </div>
          <button ref={cancelRef} type="button" className="ap-actions__a ap-actions__a--cancel" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      ) : (
        <div ref={panelRef} className={`ap-alert${leaving}`} role="alertdialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={body != null ? `${id}-b` : undefined} tabIndex={-1}>
          <div className="ap-alert__body">
            <b id={`${id}-t`}>{title}</b>
            {body != null && <p id={`${id}-b`}>{body}</p>}
          </div>
          {extra ? (
            <>
              {confirmBtn(`ap-alert__a${destructive ? " ap-alert__a--red" : ""}`)}
              {extraBtn("ap-alert__a")}
              <button ref={cancelRef} type="button" className="ap-alert__a ap-alert__a--bold" onClick={onCancel}>
                {cancelLabel}
              </button>
            </>
          ) : (
            <div className="ap-alert__acts">
              <button ref={cancelRef} type="button" className="ap-alert__a ap-alert__a--bold" onClick={onCancel}>
                {cancelLabel}
              </button>
              {confirmBtn(`ap-alert__a${destructive ? " ap-alert__a--red" : ""}`)}
            </div>
          )}
        </div>
      )}
    </>,
  );
}
