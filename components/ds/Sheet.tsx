"use client";

import { useTranslations } from "next-intl";
import { useCallback, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { getPortalRoot } from "@/lib/ui/portal";
import { IconButton } from "./Button";
import { useIsClient, useModal, usePresence } from "./useModal";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** header title (17/600) — also the dialog's accessible name */
  title: ReactNode;
  children: ReactNode;
  /** optional sticky footer (e.g. a primary button); safe-area aware */
  footer?: ReactNode;
  /** 'auto' = content height up to 88dvh (default), 'full' = always 88dvh (reference list) */
  size?: "auto" | "full";
  /** body padding: 'default' (0 20) or 'flush' (no side padding — e.g. an OptionList edge to edge) */
  padding?: "default" | "flush";
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

const EXIT_MS = 260;
const DISMISS_PX = 80;

/**
 * DESIGN.md §6.21: bottom sheet on phones, centred 560px dialog on ≥ 768.
 * --raised, top radius 20, grabber, header row 52 (title + close), scrollable body.
 * role="dialog" aria-modal, focus trap, Esc / scrim tap / swipe down closes, focus
 * returns to the trigger, page scroll locked. Portalled into #ev-portal (inside `.ev`).
 * The sheet only *closes* via `onClose` — the caller owns `open`.
 */
export function Sheet({ open, onClose, title, children, footer, size = "auto", padding = "default", initialFocusRef, className }: SheetProps) {
  const t = useTranslations("ev");
  const client = useIsClient();
  const { mounted } = usePresence(open, EXIT_MS);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  /* an overflowing body must be reachable by keyboard (Tab → arrows / PageDown / Space scroll it) */
  const [scrollable, setScrollable] = useState(false);
  const bodyRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const check = () => setScrollable(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => ro.disconnect();
  }, []);
  useModal({ open: open && mounted && client, onClose, panelRef, initialFocusRef: initialFocusRef ?? panelRef });

  /* swipe down on the grabber / header to dismiss (touch only) */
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
      panel.style.transform = "";
    }
    if (d.dy > DISMISS_PX) onClose();
  };

  if (!mounted || !client) return null;
  return createPortal(
    <div className={["sheet-root", !open && "is-leaving"].filter(Boolean).join(" ")}>
      <div className="sheet-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={["sheet", size === "full" && "sheet--full", className].filter(Boolean).join(" ")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="sheet__handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="sheet__grabber" aria-hidden="true" />
          <div className="sheet__header">
            <h2 id={titleId} className="sheet__title">
              {title}
            </h2>
            <IconButton icon="close" label={t("common.close")} onClick={onClose} className="sheet__close" />
          </div>
        </div>
        <div
          ref={bodyRef}
          className={padding === "flush" ? "sheet__body sheet__body--flush" : "sheet__body"}
          {...(scrollable ? { tabIndex: 0, role: "region", "aria-labelledby": titleId } : {})}
        >
          {children}
        </div>
        {footer != null && <div className="sheet__footer">{footer}</div>}
      </div>
    </div>,
    getPortalRoot(),
  );
}
