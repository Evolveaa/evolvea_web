"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore, type RefObject } from "react";
import { getAppRoot } from "@/lib/ui/portal";

export const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Keeps a component mounted while it fades/slides out.
 * `mounted` → render it; `shown` → the open (visible) state, one frame after
 * mount, for components that drive their own CSS transitions.
 * (Derived-state version of the SPA hook: no synchronous setState in effects.)
 */
export function usePresence(open: boolean, exitMs: number) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
    else setShown(false);
  }
  useEffect(() => {
    if (open) {
      const raf = window.requestAnimationFrame(() => setShown(true));
      return () => window.cancelAnimationFrame(raf);
    }
    const t = window.setTimeout(() => setMounted(false), reducedMotion() ? 100 : exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);
  return { mounted: mounted || open, shown: shown && open };
}

const subscribeNoop = () => () => {};
/** false during SSR and hydration, true afterwards (portals need the DOM). */
export function useIsClient() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
  );
}

/* stack of open modals: only the top one handles Esc / Tab */
const stack: symbol[] = [];
const stackListeners = new Set<() => void>();
const emitStack = () => stackListeners.forEach((l) => l());
let lockCount = 0;
let savedOverflow = "";

/** the DS app subtree is inert while a modal is open (portals live in #ev-portal, outside it) */
function setAppInert(on: boolean) {
  const root = getAppRoot();
  if (root) root.inert = on;
}

function lockScroll() {
  if (lockCount++ === 0) {
    const html = document.documentElement;
    savedOverflow = html.style.overflow;
    html.style.overflow = "hidden";
  }
}
function unlockScroll() {
  if (--lockCount === 0) document.documentElement.style.overflow = savedOverflow;
}

export interface ModalOptions {
  open: boolean;
  onClose: () => void;
  panelRef: RefObject<HTMLElement | null>;
  /** element to focus on open; default: the first focusable in the panel, else the panel */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Modal behaviour for Sheet and ConfirmDialog (and custom modals such as a
 * full-bleed picture viewer): focus trap, Esc closes (top-most only), page
 * scroll lock, the rest of the app inert, focus restored to the trigger.
 */
export function useModal({ open, onClose, panelRef, initialFocusRef }: ModalOptions) {
  const close = useEffectEvent(() => onClose());
  const focusTarget = useEffectEvent(() => initialFocusRef?.current ?? null);

  useEffect(() => {
    if (!open) return;
    const me = Symbol("modal");
    stack.push(me);
    emitStack();
    if (stack.length === 1) setAppInert(true);
    const trigger = document.activeElement as HTMLElement | null;
    lockScroll();

    const panel = panelRef.current;
    if (panel) {
      const target = focusTarget() ?? focusables(panel)[0] ?? panel;
      target.focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const p = panelRef.current;
      if (!p) return;
      const items = focusables(p);
      if (items.length === 0) {
        e.preventDefault();
        p.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === p || !p.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !p.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);

    return () => {
      document.removeEventListener("keydown", onKey, true);
      const i = stack.indexOf(me);
      if (i >= 0) stack.splice(i, 1);
      emitStack();
      if (stack.length === 0) setAppInert(false);
      unlockScroll();
      if (trigger && trigger.isConnected && typeof trigger.focus === "function") {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open, panelRef]);
}

/** true while any Sheet / ConfirmDialog is open (e.g. player keyboard shortcuts should pause). */
export const isModalOpen = () => stack.length > 0;

/** Reactive version of isModalOpen for rendering. */
export function useModalOpen() {
  return useSyncExternalStore(
    (l) => {
      stackListeners.add(l);
      return () => stackListeners.delete(l);
    },
    () => stack.length > 0,
    () => false,
  );
}
